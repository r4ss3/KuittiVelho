const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value)
}

export function clampStatus(status: string): string {
  const cleaned = status.toLowerCase().replace(/[^a-z_]/g, "")
  return cleaned.slice(0, 32) || "inactive"
}

export function entitlementFromStripeStatus(status: string): {
  isPro: boolean
  subscriptionStatus: string
} {
  const subscriptionStatus = clampStatus(status)
  return {
    isPro: subscriptionStatus === "active" || subscriptionStatus === "trialing",
    subscriptionStatus,
  }
}

export function subscriptionLabel(status: string, isPro: boolean, plan?: string | null): string {
  if (isPro && (status === "active" || status === "trialing")) {
    if (plan === "pienyrittaja") return "Pienyrittäjä"
    if (plan === "yrittaja") return "Yrittäjä"
    return "Pro"
  }
  switch (status) {
    case "active":
    case "trialing":
      return plan === "pienyrittaja" ? "Pienyrittäjä" : plan === "yrittaja" ? "Yrittäjä" : "Pro"
    case "free":
      return "Kokeilu"
    case "canceled":
    case "cancelled":
      return "Peruttu"
    case "past_due":
      return "Maksu myöhässä"
    case "unpaid":
      return "Maksamatta"
    case "incomplete":
    case "incomplete_expired":
      return "Kesken"
    case "paused":
      return "Tauolla"
    default:
      return isPro ? "Pro-jäsen" : "Ilmainen"
  }
}

export function stripeCustomerId(value: unknown): string | null {
  if (typeof value === "string") return value.startsWith("cus_") ? value : null
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === "string" && id.startsWith("cus_")) return id
  }
  return null
}

export function isTrustedBrowserMutation(request: Request, configuredUrl?: string): boolean {
  if (isSameOrigin(request, configuredUrl)) return true
  const site = request.headers.get("sec-fetch-site")
  return site === "same-origin" || site === "none"
}

export function configuredSiteUrl(
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL,
  legacyUrl = process.env.NEXT_PUBLIC_URL,
): string | undefined {
  const value = (siteUrl ?? legacyUrl)?.trim()
  return value ? value : undefined
}

/** When the public site URL is set, the request Host header is not an allowlist. */
export function isSameOrigin(request: Request, configuredUrl?: string): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return false
  try {
    return origin === appOrigin(configuredUrl)
  } catch {
    try {
      return origin === new URL(request.url).origin
    } catch {
      return false
    }
  }
}

export function trustedOrigin(request: Request, configuredUrl?: string): string {
  try {
    return appOrigin(configuredUrl)
  } catch {
    return new URL(request.url).origin
  }
}

const INTERNAL_REDIRECT_BASE = "https://app.internal"

export function safeNextPath(value: string | null, fallback = "/tyopoyta"): string {
  if (!value) return fallback
  let decoded = value
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return fallback
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.startsWith("/\\")) return fallback
  if (decoded.includes("\\") || decoded.includes("://") || /[\u0000-\u001f\u007f]/.test(decoded)) {
    return fallback
  }
  let url: URL
  try {
    url = new URL(decoded, INTERNAL_REDIRECT_BASE)
  } catch {
    return fallback
  }
  if (url.origin !== INTERNAL_REDIRECT_BASE) return fallback
  if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return fallback
  if (url.pathname === "/login" || url.pathname.startsWith("/login/")) return fallback
  return `${url.pathname}${url.search}`
}

export function appOrigin(configuredUrl: string | undefined): string {
  if (!configuredUrl) throw new Error("CONFIG")
  const url = new URL(configuredUrl)
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("CONFIG")
  if (url.username || url.password) throw new Error("CONFIG")
  return url.origin
}
