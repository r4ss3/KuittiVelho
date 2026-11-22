import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { mapAccountUpdateError, parsePasswordChange } from "@/lib/profile-details"
import { takeToken } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)

  let body: { password?: unknown; confirm?: unknown }
  try {
    body = (await request.json()) as { password?: unknown; confirm?: unknown }
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  const parsed = parsePasswordChange(body.password, body.confirm)
  if (!parsed.ok) return jsonError("INVALID", 400, { message: parsed.error })

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)
  if (!takeToken(`profile-password:${data.user.id}`, 5, 60 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  const updated = await supabase.auth.updateUser({ password: parsed.password })
  if (updated.error) {
    return jsonError("UPSTREAM", 400, { message: mapAccountUpdateError(updated.error.message, "password") })
  }

  return jsonOk({ ok: true, message: "Salasana on vaihdettu." })
}
