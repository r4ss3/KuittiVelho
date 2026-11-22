import {
  entitlementFromStripeStatus,
  isUuid,
  stripeCustomerId,
} from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { helsinkiMonth, parsePaidPlan, planFromPriceId, type PaidPlanId } from "@/lib/plans"
import { verifyStripeSignature } from "@/lib/stripe-webhook"
import { createAdminClient } from "@/lib/supabase/admin"
import type Stripe from "stripe"

function paidPlanFromStripe(metadataPlan: string | undefined, priceId: string | undefined): PaidPlanId {
  return parsePaidPlan(metadataPlan) ?? planFromPriceId(priceId, process.env) ?? "pro"
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = request.headers.get("stripe-signature")
  if (!secret || !signature) return jsonError("invalid signature", 400)

  const payload = await request.text()
  let event: Stripe.Event
  try {
    event = verifyStripeSignature(payload, signature, secret)
  } catch {
    console.error("stripe signature verification failed")
    return jsonError("invalid signature", 400)
  }

  try {
    const admin = createAdminClient()

    if (event.type === "checkout.session.completed") {
      const session = event.data.object
      if (session.mode !== "subscription" || session.status !== "complete") return jsonOk({ received: true })
      if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
        return jsonOk({ received: true })
      }
      const userId = session.metadata?.user_id ?? session.client_reference_id
      if (!isUuid(userId)) return jsonOk({ received: true })
      const { error } = await admin
        .from("profiles")
        .update({
          is_pro: true,
          plan: paidPlanFromStripe(session.metadata?.plan, undefined),
          subscription_status: "active",
          receipts_used: 0,
          quota_month: helsinkiMonth(new Date()),
          ...(stripeCustomerId(session.customer)
            ? { stripe_customer_id: stripeCustomerId(session.customer) }
            : {}),
        })
        .eq("id", userId)
      if (error) throw new Error("profile-update")
      return jsonOk({ received: true })
    }

    if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data.object
      const entitlement =
        event.type === "customer.subscription.deleted"
          ? { isPro: false, subscriptionStatus: "canceled" }
          : entitlementFromStripeStatus(subscription.status)
      const customer = stripeCustomerId(subscription.customer)
      const userId = subscription.metadata?.user_id
      const priceId = subscription.items?.data?.[0]?.price?.id
      const patch = entitlement.isPro
        ? {
            is_pro: true,
            plan: paidPlanFromStripe(subscription.metadata?.plan, priceId),
            subscription_status: entitlement.subscriptionStatus,
            ...(customer ? { stripe_customer_id: customer } : {}),
          }
        : {
            is_pro: false,
            plan: "trial",
            subscription_status: entitlement.subscriptionStatus,
            ...(customer ? { stripe_customer_id: customer } : {}),
          }

      const query = admin.from("profiles").update(patch)
      const { error } = isUuid(userId)
        ? await query.eq("id", userId)
        : customer
          ? await query.eq("stripe_customer_id", customer)
          : { error: null }

      if (error) throw new Error("profile-update")
      return jsonOk({ received: true })
    }

    return jsonOk({ received: true })
  } catch {
    console.error("stripe webhook handling failed", event.id, event.type)
    return jsonError("webhook failed", 500)
  }
}
