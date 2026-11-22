import { extensionForMime, resolveReceiptType } from "@/lib/files"
import { suggestedBasename } from "@/lib/filenames"
import { readReceipt } from "@/lib/gemini"
import { jsonError, jsonOk } from "@/lib/http"
import { configuredSiteUrl, isSameOrigin } from "@/lib/billing"
import { MAX_RECEIPT_BYTES, MAX_REQUEST_BYTES } from "@/lib/constants"
import { PLAN_RECEIPT_LIMIT, type PlanId } from "@/lib/plans"
import { takeToken } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { toSafeCount } from "@/lib/usage"

export const maxDuration = 60

type CreditResult = {
  allowed?: boolean
  reason?: string
  receipts_used?: number
  is_pro?: boolean
  plan?: string
}

function asPlan(value: unknown): PlanId {
  if (value === "pienyrittaja" || value === "yrittaja" || value === "pro" || value === "trial") return value
  return "trial"
}

const MIN_BYTES = 32

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "local"
}

export async function POST(request: Request) {
  if (!isSameOrigin(request, configuredSiteUrl())) {
    return jsonError("BAD_REQUEST", 403)
  }
  if (!takeToken(`receipt-ip:${clientKey(request)}`, 20, 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  const declaredLength = request.headers.get("content-length")
  if (declaredLength === null) return jsonError("BAD_REQUEST", 411)
  const length = Number(declaredLength)
  if (!Number.isSafeInteger(length) || length <= 0 || length > MAX_REQUEST_BYTES) {
    return jsonError("FILE_TOO_LARGE", 413)
  }

  let supabase: Awaited<ReturnType<typeof createClient>>
  try {
    supabase = await createClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return jsonError("UNAUTHENTICATED", 401)

  if (!takeToken(`receipt:${data.user.id}`, 8, 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }
  if (!takeToken(`receipt-hour:${data.user.id}`, 40, 60 * 60_000)) {
    return jsonError("RATE_LIMITED", 429)
  }

  let file: File
  try {
    const form = await request.formData()
    const entry = form.get("file")
    if (!(entry instanceof File)) return jsonError("BAD_REQUEST", 400)
    file = entry
  } catch {
    return jsonError("BAD_REQUEST", 400)
  }

  if (file.size < MIN_BYTES) return jsonError("BAD_REQUEST", 400)
  if (file.size > MAX_RECEIPT_BYTES) return jsonError("FILE_TOO_LARGE", 413)

  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > MAX_RECEIPT_BYTES) return jsonError("FILE_TOO_LARGE", 413)
  const mime = resolveReceiptType(bytes, file.type)
  if (!mime) return jsonError("UNSUPPORTED_TYPE", 415)

  let admin: ReturnType<typeof createAdminClient>
  try {
    admin = createAdminClient()
  } catch {
    return jsonError("CONFIG", 503)
  }

  const consumed = await admin.rpc("consume_receipt_credit", { profile_id: data.user.id })
  if (consumed.error || !consumed.data || typeof consumed.data !== "object") {
    return jsonError("UPSTREAM", 502)
  }

  const credit = consumed.data as CreditResult
  const receiptsUsed = toSafeCount(credit.receipts_used)
  const isPro = credit.is_pro === true
  const plan = asPlan(credit.plan)
  const limit = PLAN_RECEIPT_LIMIT[plan]

  if (credit.allowed !== true) {
    if (credit.reason === "missing") return jsonError("PROFILE_MISSING", 409)
    return jsonError(credit.reason === "trial_expired" ? "TRIAL_EXPIRED" : "LIMIT_REACHED", 402, {
      receiptsUsed,
      isPro,
      plan,
      limit,
      reason: credit.reason ?? "limit",
    })
  }

  try {
    const receipt = await readReceipt(bytes, mime)
    return jsonOk({
      date: receipt.date,
      vendor: receipt.vendor,
      amount: receipt.amount,
      vatAmount: receipt.vatAmount,
      selite: receipt.selite,
      kululaji: receipt.kululaji,
      netAmount: receipt.netAmount,
      vatRate: receipt.vatRate,
      paymentMethod: receipt.paymentMethod,
      missingFields: receipt.missingFields,
      suggestedFilename: suggestedBasename(receipt),
      extension: extensionForMime(mime),
      receiptsUsed,
      isPro,
      plan,
      limit,
    })
  } catch (error) {
    const refund = await admin.rpc("refund_receipt_credit", { profile_id: data.user.id })
    if (refund.error) console.error("receipt credit refund failed")
    console.error("receipt read failed:", error)
    if (error instanceof Error && error.message === "CONFIG") {
      return jsonError("CONFIG", 503)
    }
    return jsonError("UPSTREAM", 502)
  }
}
