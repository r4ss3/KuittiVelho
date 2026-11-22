import { appOrigin, configuredSiteUrl, isSameOrigin, stripeCustomerId } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { effectivePlan, parsePaidPlan, stripePriceId } from "@/lib/plans"
import { takeToken } from "@/lib/rate-limit"
import { getStripeClient } from "@/lib/stripe-webhook"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) {
    return jsonError("BAD_REQUEST", 403)
  }

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)
  if (!data.user.email) return jsonError("BAD_REQUEST", 400)

  if (!takeToken(`checkout:${data.user.id}`, 5, 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  let requested: unknown
  try {
    const body = (await request.json()) as { plan?: unknown }
    requested = body?.plan
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }
  const plan = parsePaidPlan(requested)
  if (!plan) return jsonError("BAD_REQUEST", 400)

  const priceId = stripePriceId(plan, process.env)
  if (!priceId) return jsonError("CONFIG", 503)

  let origin: string
  try {
    origin = appOrigin(configuredSiteUrl())
  } catch {
    return jsonError("CONFIG", 503)
  }

  let customer: string | null
  try {
    const admin = createAdminClient()
    const profile = await admin
      .from("profiles")
      .select("is_pro, plan, stripe_customer_id")
      .eq("id", data.user.id)
      .maybeSingle()
    if (profile.error || !profile.data) return jsonError("PROFILE_MISSING", 409)
    if (profile.data.is_pro === true && effectivePlan(profile.data.plan, true) === plan) {
      return jsonError("ALREADY_PRO", 409)
    }
    customer = stripeCustomerId(profile.data.stripe_customer_id)
  } catch {
    return jsonError("CONFIG", 503)
  }

  try {
    const stripe = getStripeClient()
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale: "fi",
      client_reference_id: data.user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/tyopoyta?checkout=success`,
      cancel_url: `${origin}/tyopoyta?checkout=cancel`,
      metadata: { user_id: data.user.id, plan },
      subscription_data: { metadata: { user_id: data.user.id, plan } },
      ...(customer ? { customer } : { customer_email: data.user.email }),
    })

    if (!session.url || !session.url.startsWith("https://checkout.stripe.com/")) {
      return jsonError("UPSTREAM", 502)
    }

    return jsonOk({ url: session.url })
  } catch {
    console.error("stripe checkout failed")
    return jsonError("UPSTREAM", 502)
  }
}
