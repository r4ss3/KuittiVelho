import { configuredSiteUrl, isSameOrigin, stripeCustomerId } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { takeToken } from "@/lib/rate-limit"
import { getStripeClient } from "@/lib/stripe-webhook"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

const REDACTED_EMAIL = "poistettu@kuittivelho.invalid"

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)

  let body: { confirm?: unknown }
  try {
    body = (await request.json()) as { confirm?: unknown }
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }
  if (body.confirm !== "POISTA") return jsonError("BAD_REQUEST", 400)

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)
  if (!takeToken(`account-delete:${data.user.id}`, 3, 60 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  const email = data.user.email?.trim().toLowerCase() ?? ""

  try {
    const admin = createAdminClient()
    const profile = await admin
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", data.user.id)
      .maybeSingle()
    if (profile.error) return jsonError("UPSTREAM", 502)

    const customer = stripeCustomerId(profile.data?.stripe_customer_id)
    if (customer) {
      try {
        const stripe = getStripeClient()
        for (const status of ["active", "trialing", "past_due"] as const) {
          const list = await stripe.subscriptions.list({ customer, status, limit: 20 })
          for (const subscription of list.data) {
            await stripe.subscriptions.cancel(subscription.id)
          }
        }
      } catch {
        return jsonError("UPSTREAM", 502)
      }
    }

    if (email) {
      const removed = await admin
        .from("license_orders")
        .delete()
        .eq("contact_email", email)
        .eq("status", "pending")
      if (removed.error) return jsonError("UPSTREAM", 502)

      const redacted = await admin
        .from("license_orders")
        .update({
          company_name: "Poistettu tili",
          contact_name: null,
          contact_email: REDACTED_EMAIL,
          einvoice_address: null,
          operator_code: null,
          reference: null,
        })
        .eq("contact_email", email)
      if (redacted.error) return jsonError("UPSTREAM", 502)
    }

    const deleted = await admin.auth.admin.deleteUser(data.user.id)
    if (deleted.error) return jsonError("UPSTREAM", 502)
  } catch {
    return jsonError("CONFIG", 503)
  }

  try {
    await supabase.auth.signOut()
  } catch {
    // Tili on jo poistettu. Selain ohjataan etusivulle vaikka evästeen sulkeminen epäonnistuu.
  }

  return jsonOk({ ok: true })
}
