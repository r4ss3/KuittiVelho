import { appOrigin, isSameOrigin, stripeCustomerId } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { takeToken } from "@/lib/rate-limit"
import { getStripeClient } from "@/lib/stripe-webhook"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  if (!isSameOrigin(request, process.env.NEXT_PUBLIC_URL)) {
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

  const priceId = process.env.STRIPE_PRICE_ID
  if (!priceId || !priceId.startsWith("price_")) return jsonError("CONFIG", 503)

  let origin: string
  try {
    origin = appOrigin(process.env.NEXT_PUBLIC_URL)
  } catch {
    return jsonError("CONFIG", 503)
  }

  const profile = await supabase
    .from("profiles")
    .select("is_pro, stripe_customer_id")
    .eq("id", data.user.id)
    .maybeSingle()

  if (profile.error || !profile.data) return jsonError("PROFILE_MISSING", 409)
  if (profile.data.is_pro === true) return jsonError("ALREADY_PRO", 409)

  const customer = stripeCustomerId(profile.data.stripe_customer_id)

  try {
    const stripe = getStripeClient()
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale: "fi",
      client_reference_id: data.user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/?checkout=success`,
      cancel_url: `${origin}/?checkout=cancel`,
      metadata: { user_id: data.user.id },
      subscription_data: { metadata: { user_id: data.user.id } },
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
