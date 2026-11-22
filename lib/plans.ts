import { toSafeCount } from "@/lib/usage"

export const TRIAL_DAYS = 7
export const TRIAL_RECEIPT_LIMIT = 30

export const PAID_PLANS = ["pienyrittaja", "yrittaja", "pro"] as const
export type PaidPlanId = (typeof PAID_PLANS)[number]
export type PlanId = "trial" | PaidPlanId

const DAY_MS = 86_400_000

export const PLAN_RECEIPT_LIMIT: Record<PlanId, number | null> = {
  trial: TRIAL_RECEIPT_LIMIT,
  pienyrittaja: 200,
  yrittaja: 500,
  pro: null,
}

export function parsePaidPlan(value: unknown): PaidPlanId | null {
  if (value === "pienyrittaja" || value === "yrittaja" || value === "pro") return value
  return null
}

export function effectivePlan(plan: unknown, isPro: boolean): PlanId {
  const paid = parsePaidPlan(plan)
  if (isPro && paid) return paid
  if (isPro) return "pro"
  return "trial"
}

export function planTitle(plan: PlanId): string {
  switch (plan) {
    case "pienyrittaja":
      return "Pienyrittäjä"
    case "yrittaja":
      return "Yrittäjä"
    case "pro":
      return "Pro"
    default:
      return "Kokeilu"
  }
}

export function planBadge(plan: PlanId, allowed: boolean): string {
  if (plan === "trial") return allowed ? "Kokeilu" : "Ilmainen"
  return planTitle(plan)
}

export function trialDaysRemaining(createdAt: Date, now: Date): number {
  const left = createdAt.getTime() + TRIAL_DAYS * DAY_MS - now.getTime()
  if (!Number.isFinite(left) || left <= 0) return 0
  return Math.ceil(left / DAY_MS)
}

export function helsinkiMonth(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Helsinki",
    year: "numeric",
    month: "2-digit",
  }).format(now)
  return parts.slice(0, 7)
}

export function stripePriceId(
  plan: PaidPlanId,
  env: Record<string, string | undefined>,
): string | null {
  const specific =
    plan === "pienyrittaja"
      ? env.STRIPE_PRICE_PIENYRITTAJA
      : plan === "yrittaja"
        ? env.STRIPE_PRICE_YRITTAJA
        : env.STRIPE_PRICE_PRO || env.STRIPE_PRICE_ID
  if (!specific || !specific.startsWith("price_")) return null
  return specific
}

export function planFromPriceId(
  priceId: string | null | undefined,
  env: Record<string, string | undefined>,
): PaidPlanId | null {
  if (!priceId) return null
  for (const plan of PAID_PLANS) {
    if (stripePriceId(plan, env) === priceId) return plan
  }
  return null
}

export type AccessSnapshot = {
  plan: PlanId
  allowed: boolean
  reason: "ok" | "trial_expired" | "limit"
  used: number
  limit: number | null
  remaining: number | null
  daysLeft: number | null
  label: string
  badge: string
  blockedMessage: string | null
}

export function describeAccess(input: {
  plan: unknown
  isPro: boolean
  receiptsUsed: number
  createdAt: string | Date | null
  now?: Date
}): AccessSnapshot {
  const now = input.now ?? new Date()
  const plan = effectivePlan(input.plan, input.isPro)
  const used = toSafeCount(input.receiptsUsed)
  const limit = PLAN_RECEIPT_LIMIT[plan]
  const remaining = limit === null ? null : Math.max(0, limit - used)
  const created = input.createdAt ? new Date(input.createdAt) : null
  const daysLeft = plan === "trial" && created && !Number.isNaN(created.getTime()) ? trialDaysRemaining(created, now) : plan === "trial" ? 0 : null

  if (plan === "pro") {
    return {
      plan,
      allowed: true,
      reason: "ok",
      used,
      limit: null,
      remaining: null,
      daysLeft: null,
      label: "Pro • Rajaton määrä kuitteja",
      badge: "Pro",
      blockedMessage: null,
    }
  }

  if (plan === "trial") {
    if (daysLeft === 0) {
      return {
        plan,
        allowed: false,
        reason: "trial_expired",
        used,
        limit,
        remaining,
        daysLeft: 0,
        label: "Kokeilujakso on päättynyt",
        badge: "Ilmainen",
        blockedMessage:
          "7 päivän kokeilu on päättynyt. Valitse paketti, niin voit jatkaa kuittien käsittelyä.",
      }
    }
    if (remaining === 0) {
      return {
        plan,
        allowed: false,
        reason: "limit",
        used,
        limit,
        remaining: 0,
        daysLeft,
        label: "Kokeilun kuitit on käytetty",
        badge: "Ilmainen",
        blockedMessage: "Kokeilun 30 kuittia on käytetty. Valitse paketti jatkaaksesi.",
      }
    }
    return {
      plan,
      allowed: true,
      reason: "ok",
      used,
      limit,
      remaining,
      daysLeft,
      label: `${daysLeft} pv kokeilua jäljellä • ${remaining} / ${TRIAL_RECEIPT_LIMIT} kuittia`,
      badge: "Kokeilu",
      blockedMessage: null,
    }
  }

  const title = planTitle(plan)
  if (remaining === 0) {
    return {
      plan,
      allowed: false,
      reason: "limit",
      used,
      limit,
      remaining: 0,
      daysLeft: null,
      label: "Tämän kuun kiintiö on täynnä",
      badge: title,
      blockedMessage: "Tämän kuun kiintiö on täynnä. Päivitä pakettia tai odota kuun vaihtumista.",
    }
  }

  return {
    plan,
    allowed: true,
    reason: "ok",
    used,
    limit,
    remaining,
    daysLeft: null,
    label: `${title} • ${remaining} / ${limit} kuittia`,
    badge: title,
    blockedMessage: null,
  }
}
