import {
  alignAccountingCategory,
  asExpenseCategory,
  asPaymentMethod,
  asVatRate,
  type ExpenseCategory,
  type PaymentMethod,
  type VatRate,
} from "@/lib/accounting"

const CANONICAL_FIELDS = ["päivämäärä", "myyjän nimi", "loppusumma", "ALV-erittely"] as const
const EXTRA_FIELDS = ["Y-tunnus", "tositteen selite", "maksutapa", "kuittinumero"] as const

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export type ReceiptExtract = {
  date: string | null
  vendor: string | null
  amount: number | null
  vatAmount: number | null
  selite: string | null
  kululaji: ExpenseCategory | null
  netAmount: number | null
  vatRate: VatRate | null
  paymentMethod: PaymentMethod
  missingFields: string[]
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

export function asMoney(value: unknown): number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000) return null
    return roundMoney(value)
  }

  if (typeof value === "string") {
    const normalized = value.trim().replace(/\s/g, "").replace(",", ".")
    if (!/^\d+(\.\d+)?$/.test(normalized)) return null
    return asMoney(Number(normalized))
  }

  return null
}

export function asReceiptDate(value: unknown): string | null {
  if (typeof value !== "string") return null
  const match = DATE_PATTERN.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1990 || year > 2100) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return `${match[1]}-${match[2]}-${match[3]}`
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null
  const cleaned = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
  return cleaned.length > 0 ? cleaned : null
}

function cleanLabel(value: unknown): (typeof EXTRA_FIELDS)[number] | null {
  if (typeof value !== "string") return null
  const cleaned = value
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .toLowerCase()
  return EXTRA_FIELDS.find((field) => field.toLowerCase() === cleaned) ?? null
}

export function parseModelJson(text: string): unknown {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed) as unknown
  } catch {
    const start = trimmed.indexOf("{")
    const end = trimmed.lastIndexOf("}")
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1)) as unknown
    throw new Error("invalid-json")
  }
}

export function normalizeReceipt(input: unknown): ReceiptExtract {
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {}
  const date = asReceiptDate(record.date)
  const vendor = cleanText(record.vendor, 120)
  const amount = asMoney(record.amount)
  let vatAmount = asMoney(record.vatAmount)
  if (amount !== null && vatAmount !== null && vatAmount > amount + 0.001) vatAmount = null
  const selite = cleanText(record.selite, 180)
  const vatRate = asVatRate(record.alv_prosentti ?? record.vatRate)
  const kululaji = alignAccountingCategory(asExpenseCategory(record.kululaji), date, vatRate)
  const paymentMethod = asPaymentMethod(record.paymentMethod ?? record.maksutapa)
  let netAmount = asMoney(record.veroton_summa ?? record.netAmount)
  if (amount !== null && netAmount !== null && netAmount > amount + 0.001) netAmount = null
  if (netAmount === null && amount !== null && vatAmount !== null) {
    const derived = roundMoney(amount - vatAmount)
    if (derived >= 0) netAmount = derived
  }
  const extras: string[] = []
  if (Array.isArray(record.missingFields)) {
    for (const field of record.missingFields) {
      const label = cleanLabel(field)
      if (!label || extras.includes(label)) continue
      extras.push(label)
      if (extras.length >= 4) break
    }
  }

  const present = {
    päivämäärä: date !== null,
    "myyjän nimi": vendor !== null,
    loppusumma: amount !== null,
    "ALV-erittely": vatAmount !== null,
  }
  const missingFields = [
    ...CANONICAL_FIELDS.filter((field) => !present[field]),
    ...extras,
  ]

  return { date, vendor, amount, vatAmount, selite, kululaji, netAmount, vatRate, paymentMethod, missingFields }
}
