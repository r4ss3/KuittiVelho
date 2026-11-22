import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { jsonError, jsonOk } from "@/lib/http"
import { parseLicenseOrder } from "@/lib/license-order"
import { takeToken } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"

function hasOrderConsent(body: unknown): boolean {
  if (!body || typeof body !== "object") return false
  const consent = (body as { consent?: unknown }).consent
  return consent === true || consent === "on" || consent === "true"
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "local"
}

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) {
    return jsonError("BAD_REQUEST", 403)
  }

  const length = Number(request.headers.get("content-length") ?? "0")
  if (Number.isFinite(length) && length > 8_000) return jsonError("BAD_REQUEST", 413)

  if (!takeToken(`license-order:${clientKey(request)}`, 5, 10 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  let body: unknown
  try {
    body = await readOrderBody(request)
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  const order = parseLicenseOrder(body)
  if (!order || !hasOrderConsent(body)) return jsonError("BAD_REQUEST", 400)

  try {
    const admin = createAdminClient()
    const { error } = await admin.from("license_orders").insert({
      company_name: order.companyName,
      business_id: order.businessId,
      contact_name: order.contactName,
      contact_email: order.contactEmail,
      billing_method: order.billingMethod,
      einvoice_address: order.einvoiceAddress,
      operator_code: order.operatorCode,
      reference: order.reference,
    })
    if (error) {
      if (error.code === "PGRST204" || error.code === "PGRST205" || error.code === "42703") {
        return jsonError("SCHEMA", 503)
      }
      return jsonError("UPSTREAM", 502)
    }
  } catch {
    return jsonError("CONFIG", 503)
  }

  return jsonOk({ ok: true })
}

async function readOrderBody(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? ""
  if (type.includes("application/json")) return request.json()
  if (
    type.includes("application/x-www-form-urlencoded") ||
    type.includes("multipart/form-data")
  ) {
    return recordFromFormData(await request.formData())
  }

  const text = await request.text()
  if (!text.trim()) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return recordFromFormData(new URLSearchParams(text))
  }
}

function recordFromFormData(form: FormData | URLSearchParams): Record<string, string> {
  const record: Record<string, string> = {}
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") record[key] = value
  }
  return record
}
