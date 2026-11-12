import { FREE_RECEIPT_LIMIT } from "@/lib/constants"

export function toSafeCount(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number) || number < 0) return 0
  return Math.min(Math.floor(number), 1_000_000_000)
}

export function remainingFreeReceipts(receiptsUsed: number, isPro: boolean): number {
  if (isPro) return FREE_RECEIPT_LIMIT
  return Math.max(0, FREE_RECEIPT_LIMIT - toSafeCount(receiptsUsed))
}

export function usageLabel(receiptsUsed: number, isPro: boolean): string {
  if (isPro) return "Pro-tili: Rajaton käyttö"
  const remaining = remainingFreeReceipts(receiptsUsed, false)
  return `Ilmaisia kuitteja jäljellä: ${remaining} / ${FREE_RECEIPT_LIMIT}`
}

export function membershipLabel(isPro: boolean): "Pro-jäsen" | "Ilmainen" {
  return isPro ? "Pro-jäsen" : "Ilmainen"
}

export function canProcessReceipt(receiptsUsed: number, isPro: boolean): boolean {
  return isPro || toSafeCount(receiptsUsed) < FREE_RECEIPT_LIMIT
}
