import { appOrigin, configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { mapAccountUpdateError, parseNewEmail } from "@/lib/profile-details"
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
  if (!takeToken(`profile-email:${data.user.id}`, 5, 60 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  const parsed = parseNewEmail(body.email, data.user.email ?? null)
  if (!parsed.ok) return jsonError("INVALID", 400, { message: parsed.error })

  const updated = await supabase.auth.updateUser(
    { email: parsed.email },
    { emailRedirectTo: `${redirectOrigin()}/auth/callback` },
  )
  if (updated.error) {
    return jsonError("UPSTREAM", 400, { message: mapAccountUpdateError(updated.error.message, "email") })
  }

  const applied = updated.data.user?.email?.trim().toLowerCase() === parsed.email
  return jsonOk({
    ok: true,
    pending: !applied,
    message: applied
      ? "Sähköpostiosoite on vaihdettu."
      : "Vahvistuslinkki lähetetty uuteen sähköpostiosoitteeseesi. Jos vahvistus pyydetään myös nykyisestä osoitteesta, avaa sekin viesti.",
  })
}
