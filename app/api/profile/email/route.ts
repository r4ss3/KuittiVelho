import { appOrigin, configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import {
  EMAIL_LINKS_SENT_MESSAGE,
  EMAIL_SEND_LIMIT_MESSAGE,
  isAuthRateLimit,
  isGoogleOnlyAccount,
  mapAccountUpdateError,
  parseNewEmail,
} from "@/lib/profile-details"
import { takeToken } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

function redirectOrigin(): string {
  try {
    return appOrigin(configuredSiteUrl())
  } catch {
    return "http://localhost:3000"
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)

  let body: { email?: unknown }
  try {
    body = (await request.json()) as { email?: unknown }
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)
  if (isGoogleOnlyAccount(data.user)) {
    return jsonError("INVALID", 400, {
      message: "Sähköpostiosoite hallinnoidaan Google-tilin kautta.",
    })
  }

  const parsed = parseNewEmail(body.email, data.user.email ?? null)
  if (!parsed.ok) return jsonError("INVALID", 400, { message: parsed.error })
  if (!takeToken(`profile-email:${data.user.id}`, 5, 60 * 60_000)) {
    return jsonError("RATE_LIMITED", 429, { message: EMAIL_SEND_LIMIT_MESSAGE })
  }

  const updated = await supabase.auth.updateUser(
    { email: parsed.email },
    { emailRedirectTo: `${redirectOrigin()}/auth/callback` },
  )
  if (updated.error) {
    if (isAuthRateLimit(updated.error.message, updated.error.status)) {
      return jsonError("RATE_LIMITED", 429, { message: EMAIL_SEND_LIMIT_MESSAGE })
    }
    return jsonError("UPSTREAM", 400, { message: mapAccountUpdateError(updated.error.message, "email") })
  }

  const applied = updated.data.user?.email?.trim().toLowerCase() === parsed.email
  return jsonOk({
    ok: true,
    pending: !applied,
    message: applied ? "Sähköpostiosoite on vaihdettu." : EMAIL_LINKS_SENT_MESSAGE,
  })
}
