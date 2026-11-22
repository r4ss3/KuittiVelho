import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import {
  EMAIL_SEND_LIMIT_MESSAGE,
  PASSWORD_CHANGED_MESSAGE,
  isAuthRateLimit,
  isGoogleOnlyAccount,
  mapAccountUpdateError,
  parseAuthCode,
  parsePasswordChange,
} from "@/lib/profile-details"
import { takeToken } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)

  let body: { action?: unknown; password?: unknown; confirm?: unknown; nonce?: unknown }
  try {
    body = (await request.json()) as { action?: unknown; password?: unknown; confirm?: unknown; nonce?: unknown }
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
    return jsonError("INVALID", 400, { message: "Salasana hallinnoidaan Google-tilin kautta." })
  }

  if (body.action === "code") {
    if (!takeToken(`profile-password-code:${data.user.id}`, 3, 10 * 60_000)) {
      return jsonError("RATE_LIMITED", 429, { message: EMAIL_SEND_LIMIT_MESSAGE })
    }
    const sent = await supabase.auth.reauthenticate()
    if (sent.error) {
      if (isAuthRateLimit(sent.error.message, sent.error.status)) {
        return jsonError("RATE_LIMITED", 429, { message: EMAIL_SEND_LIMIT_MESSAGE })
      }
      return jsonError("UPSTREAM", 400, { message: mapAccountUpdateError(sent.error.message, "password") })
    }
    return jsonOk({ ok: true })
  }

  if (body.action !== "save") return jsonError("BAD_REQUEST", 400)

  const parsed = parsePasswordChange(body.password, body.confirm)
  if (!parsed.ok) return jsonError("INVALID", 400, { message: parsed.error })
  const nonce = parseAuthCode(body.nonce)
  if (!nonce) return jsonError("INVALID", 400, { message: "Anna 6-numeroinen koodi." })
  if (!takeToken(`profile-password-save:${data.user.id}`, 8, 10 * 60_000)) {
    return jsonError("RATE_LIMITED", 429, { message: "Liian monta yritystä. Odota hetki ja yritä uudelleen." })
  }

  const updated = await supabase.auth.updateUser({ password: parsed.password, nonce })
  if (updated.error) {
    if (isAuthRateLimit(updated.error.message, updated.error.status)) {
      return jsonError("RATE_LIMITED", 429, { message: "Liian monta yritystä. Odota hetki ja yritä uudelleen." })
    }
    return jsonError("UPSTREAM", 400, { message: mapAccountUpdateError(updated.error.message, "password") })
  }

  return jsonOk({ ok: true, message: PASSWORD_CHANGED_MESSAGE })
}
