import "server-only"

import Stripe from "stripe"

let stripe: Stripe | null = null

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("CONFIG")
  if (!stripe) {
    stripe = new Stripe(key, { maxNetworkRetries: 1 })
  }
  return stripe
}

export function verifyStripeSignature(payload: string, signature: string, secret: string) {
  return getStripe().webhooks.constructEvent(payload, signature, secret)
}

export function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("CONFIG")
  return new Stripe(key, { maxNetworkRetries: 2 })
}
