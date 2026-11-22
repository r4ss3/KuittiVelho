import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { cleanSubscriberEmail } from "@/lib/newsletter"
import { takeToken } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "local"
}

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)
  if (!takeToken(`newsletter-off:${clientKey(request)}`, 8, 10 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  let body: { email?: unknown }
  try {
    body = (await request.json()) as { email?: unknown }
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  const email = cleanSubscriberEmail(body.email)
  if (!email) return jsonError("BAD_REQUEST", 400)

  try {
    const admin = createAdminClient()
    const { error } = await admin
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq("email", email)
      .is("unsubscribed_at", null)
    if (error && error.code !== "PGRST116") {
      if (error.code === "PGRST204" || error.code === "PGRST205" || error.code === "42P01") {
        return jsonError("SCHEMA", 503)
      }
      return jsonError("UPSTREAM", 502)
    }
  } catch {
    return jsonError("CONFIG", 503)
  }

  return jsonOk({ ok: true })
}
