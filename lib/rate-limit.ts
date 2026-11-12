type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function takeToken(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (buckets.size > 2000) {
    for (const [entryKey, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(entryKey)
    }
  }

  const entry = buckets.get(key)
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (entry.count >= limit) return false
  entry.count += 1
  return true
}

export function clearRateLimits(): void {
  buckets.clear()
}
