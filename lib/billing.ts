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

export function subscriptionLabel(status: string, isPro: boolean): string {
  if (isPro && (status === "active" || status === "trialing")) return "Pro-jäsen"
  switch (status) {
    case "active":
    case "trialing":
      return "Pro-jäsen"
    case "free":
      return "Ilmainen"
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

export function isSameOrigin(request: Request, configuredUrl?: string): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return false
  const allowed = new Set<string>()
  try {
    allowed.add(new URL(request.url).origin)
  } catch {
    return false
  }
  if (configuredUrl) {
    try {
      const parsed = new URL(configuredUrl)
      if (parsed.protocol === "https:" || parsed.protocol === "http:") allowed.add(parsed.origin)
    } catch {
      // Virheellinen julkinen osoite ei laajenna sallittujen joukkoa.
    }
  }
  return allowed.has(origin)
}

export function appOrigin(configuredUrl: string | undefined): string {
  if (!configuredUrl) throw new Error("CONFIG")
  const url = new URL(configuredUrl)
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("CONFIG")
  if (url.username || url.password) throw new Error("CONFIG")
  return url.origin
}
