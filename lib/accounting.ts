export const EXPENSE_CATEGORIES = [
  "Tavaraostot 25,5 %",
  "Tavaraostot 24 %",
  "Ostot ja tarvikkeet",
  "Palveluostot 25,5 %",
  "Palveluostot 24 %",
  "Ulkopuoliset palvelut",
  "IT ja ohjelmistot",
  "Markkinointi",
  "Matka- ja ajoneuvokulut",
  "Edustus ja neuvottelu",
  "Toimitila ja vuokrat",
  "Pienhankinnat / Kalusto",
  "Vakuutukset ja rahoituskulut",
  "Myynti 25,5 %",
  "Myynti 24 %",
  "Myynti 14 %",
  "Myynti 0 %",
  "Muut liikekulut",
] as const

export const VAT_RATES = ["25,5 %", "24 %", "14 %", "10 %", "0 %", "Useita"] as const

export const PAYMENT_METHODS = ["Pankkikortti", "Luottokortti", "Tilisiirto", "Käteinen", "Ei mainittu"] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]
export type VatRate = (typeof VAT_RATES)[number]
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

const GENERAL_VAT_CHANGE = "2024-09-01"
const RATED_ACCOUNTS = ["Myynti", "Tavaraostot", "Palveluostot"] as const

function canonical(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase().replace("25.5", "25,5")
}

export function asExpenseCategory(value: unknown): ExpenseCategory | null {
  if (typeof value !== "string") return null
  const cleaned = canonical(value)
  return EXPENSE_CATEGORIES.find((category) => canonical(category) === cleaned) ?? null
}

export function asVatRate(value: unknown): VatRate | null {
  if (typeof value !== "string") return null
  const compact = value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace("%", "")
    .replace(".", ",")
  if (compact === "useita" || compact === "monta") return "Useita"
  if (compact === "25,5" || compact === "25,50") return "25,5 %"
  if (compact === "24" || compact === "24,0") return "24 %"
  if (compact === "14" || compact === "14,0") return "14 %"
  if (compact === "10" || compact === "10,0") return "10 %"
  if (compact === "0" || compact === "0,0") return "0 %"
  return null
}

export function asPaymentMethod(value: unknown): PaymentMethod {
  if (typeof value !== "string") return "Ei mainittu"
  const cleaned = canonical(value)
  const aliases: Record<string, PaymentMethod> = {
    pankkikortti: "Pankkikortti",
    debit: "Pankkikortti",
    "debit-kortti": "Pankkikortti",
    luottokortti: "Luottokortti",
    credit: "Luottokortti",
    visa: "Luottokortti",
    mastercard: "Luottokortti",
    tilisiirto: "Tilisiirto",
    sirumaksu: "Pankkikortti",
    pankkisiirto: "Tilisiirto",
    käteinen: "Käteinen",
    kateinen: "Käteinen",
    cash: "Käteinen",
    "ei mainittu": "Ei mainittu",
  }
  return aliases[cleaned] ?? "Ei mainittu"
}

export function vatRateNumber(rate: VatRate | null): number | null {
  if (rate === "25,5 %") return 0.255
  if (rate === "24 %") return 0.24
  if (rate === "14 %") return 0.14
  if (rate === "10 %") return 0.1
  if (rate === "0 %") return 0
  return null
}

function generalRateLabel(date: string | null, vatRate: VatRate | null): "24 %" | "25,5 %" | null {
  if (vatRate === "24 %") return "24 %"
  if (date && date < GENERAL_VAT_CHANGE) return "24 %"
  if (vatRate === "25,5 %") return "25,5 %"
  return null
}

export function alignAccountingCategory(
  category: ExpenseCategory | null,
  date: string | null,
  vatRate: VatRate | null,
): ExpenseCategory | null {
  if (!category) return null
  const match = /^(Myynti|Tavaraostot|Palveluostot)\s+(24|25,5|14|10|0)\s*%$/.exec(category)
  if (!match || !RATED_ACCOUNTS.includes(match[1] as (typeof RATED_ACCOUNTS)[number])) return category
  const account = match[1]
  const current = match[2]

  if (vatRate === "14 %" || vatRate === "10 %" || vatRate === "0 %") {
    if (account !== "Myynti") return category
    return asExpenseCategory(`Myynti ${vatRate}`) ?? category
  }
  if (vatRate === "Useita") return category

  const target = generalRateLabel(date, vatRate)
  if (!target || (current !== "24" && current !== "25,5")) return category
  return asExpenseCategory(`${account} ${target}`) ?? category
}
