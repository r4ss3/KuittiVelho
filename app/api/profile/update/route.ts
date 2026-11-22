import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { parseProfileDetails } from "@/lib/profile-details"
import { takeToken } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

function isMissingColumn(code: string | undefined): boolean {
  return code === "PGRST204" || code === "42703" || code === "PGRST205"
}

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) return jsonError("BAD_REQUEST", 403)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  const parsed = parseProfileDetails(body)
  if (!parsed.ok) {
    return jsonError("INVALID", 400, {
      fullName: parsed.fields.fullName ?? null,
      companyName: parsed.fields.companyName ?? null,
      businessId: parsed.fields.businessId ?? null,
    })
  }

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)
  if (!takeToken(`profile-update:${data.user.id}`, 12, 10 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  try {
    const admin = createAdminClient()
    const updated = await admin
      .from("profiles")
      .update({
        full_name: parsed.value.fullName,
        company_name: parsed.value.companyName,
        business_id: parsed.value.businessId,
      })
      .eq("id", data.user.id)
      .select("id")
      .maybeSingle()

    if (updated.error) {
      if (isMissingColumn(updated.error.code)) return jsonError("SCHEMA", 503)
      if (updated.error.code === "23514") return jsonError("INVALID", 400)
      return jsonError("UPSTREAM", 502)
    }
    if (!updated.data) return jsonError("UPSTREAM", 502)

    const existing = await admin.auth.admin.getUserById(data.user.id)
    const metadata =
      existing.data.user?.user_metadata && typeof existing.data.user.user_metadata === "object"
        ? existing.data.user.user_metadata
        : {}
    const renamed = await admin.auth.admin.updateUserById(data.user.id, {
      user_metadata: { ...metadata, full_name: parsed.value.fullName },
    })
    if (renamed.error) return jsonError("UPSTREAM", 502)
  } catch {
    return jsonError("CONFIG", 503)
  }

  return jsonOk({ ok: true })
}
