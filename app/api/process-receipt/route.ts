import { extensionForMime, resolveReceiptType } from "@/lib/files"
import { suggestedBasename } from "@/lib/filenames"
import { readReceipt } from "@/lib/gemini"
import { jsonError, jsonOk } from "@/lib/http"
import { isSameOrigin } from "@/lib/billing"
import { MAX_RECEIPT_BYTES, MAX_REQUEST_BYTES, FREE_RECEIPT_LIMIT } from "@/lib/constants"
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
}

const MIN_BYTES = 32

export async function POST(request: Request) {
  if (!isSameOrigin(request, process.env.NEXT_PUBLIC_URL)) {
    return jsonError("BAD_REQUEST", 403)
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

  if (credit.allowed !== true) {
    if (credit.reason === "missing") return jsonError("PROFILE_MISSING", 409)
    return jsonError("LIMIT_REACHED", 402, {
      receiptsUsed,
      isPro,
      limit: FREE_RECEIPT_LIMIT,
    })
  }

  try {
    const receipt = await readReceipt(bytes, mime)
    return jsonOk({
      date: receipt.date,
      vendor: receipt.vendor,
      amount: receipt.amount,
      vatAmount: receipt.vatAmount,
      missingFields: receipt.missingFields,
      suggestedFilename: suggestedBasename(receipt),
      extension: extensionForMime(mime),
      receiptsUsed,
      isPro,
      limit: FREE_RECEIPT_LIMIT,
    })
  } catch (failure) {
    const refund = await admin.rpc("refund_receipt_credit", { profile_id: data.user.id })
    if (refund.error) console.error("receipt credit refund failed")
    if (failure instanceof Error && failure.message === "CONFIG") {
      return jsonError("CONFIG", 503)
    }
    console.error("receipt read failed")
    return jsonError("UPSTREAM", 502)
  }
}
