export function toSafeCount(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number) || number < 0) return 0
  return Math.min(Math.floor(number), 1_000_000_000)
}
