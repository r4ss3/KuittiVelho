const RESERVED_WINDOWS_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

export function sanitizeFilenamePart(value: string, fallback: string): string {
  const cleaned = value
    .normalize("NFKC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, 120)

  if (!cleaned || RESERVED_WINDOWS_NAME.test(cleaned)) return fallback
  return cleaned
}

export function basenameOnly(name: string): string {
  const cut = name.split(/[/\\]/).pop() ?? "kuitti"
  return sanitizeFilenamePart(cut, "kuitti").slice(0, 180)
}

export function suggestedBasename(input: {
  date: string | null
  vendor: string | null
  amount: number | null
}): string {
  const date = input.date ?? "paivays-puuttuu"
  const vendor = sanitizeFilenamePart(input.vendor ?? "", "myyja-puuttuu").slice(0, 60)
  const amount = input.amount === null ? "summa-puuttuu" : input.amount.toFixed(2)
  return sanitizeFilenamePart(`${date}_${vendor}_${amount}`, "kuitti")
}

export function applyRunningNumber(index: number, enabled: boolean, basename: string): string {
  if (!enabled) return basename
  const prefix = String(index + 1).padStart(3, "0")
  return `${prefix}_${basename}`
}

export function uniqueFilenames(names: string[]): string[] {
  const seen = new Map<string, number>()
  return names.map((name) => {
    const key = name.toLowerCase()
    const count = seen.get(key) ?? 0
    seen.set(key, count + 1)
    if (count === 0) return name
    const dot = name.lastIndexOf(".")
    const suffix = `-${count + 1}`
    if (dot <= 0) return `${name}${suffix}`
    return `${name.slice(0, dot)}${suffix}${name.slice(dot)}`
  })
}

export function buildExportNames(
  items: { basename: string; extension: "pdf" | "jpg" | "png" }[],
  numbered: boolean,
): string[] {
  const named = items.map((item, index) => {
    const base = sanitizeFilenamePart(item.basename, "kuitti")
    return `${applyRunningNumber(index, numbered, base)}.${item.extension}`
  })
  return uniqueFilenames(named)
}
