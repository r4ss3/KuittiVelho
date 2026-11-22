export type SummaryRow = {
  voucher: string
  date: string | null
  vendor: string | null
  selite: string | null
  kululaji: string | null
  netAmount: number | null
  vatRate: string | null
  vatAmount: number | null
  amount: number | null
  paymentMethod: string | null
  filename: string
  missingFields: string[]
}

export function formatFiNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return ""
  return value.toFixed(2).replace(".", ",")
}

export function formatFiDate(iso: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ""
  const [year, month, day] = iso.split("-")
  return `${day}.${month}.${year}`
}

export function csvCell(value: string): string {
  let safe = value.replace(/\r\n|\r|\n/g, " ").replace(/\t/g, " ")
  if (/^[=+\-@]/.test(safe)) safe = `'${safe}`
  if (/[;"']/.test(safe)) return `"${safe.replace(/"/g, '""')}"`
  return safe
}

export function buildSummaryCsv(rows: SummaryRow[]): string {
  const header = [
    "Tositenumero",
    "Päivämäärä",
    "Toimittaja",
    "Selite",
    "Kululaji / Tili",
    "Veroton EUR",
    "ALV %",
    "ALV EUR",
    "Yhteensä EUR",
    "Maksutapa",
    "Tiedostonimi",
    "Kirjanpitokelpoinen",
    "Puuttuvat tiedot",
  ]

  const lines = rows.map((row) =>
    [
      row.voucher,
      formatFiDate(row.date),
      row.vendor ?? "",
      row.selite ?? "",
      row.kululaji ?? "",
      formatFiNumber(row.netAmount),
      row.vatRate ?? "",
      formatFiNumber(row.vatAmount),
      formatFiNumber(row.amount),
      row.paymentMethod ?? "Ei mainittu",
      row.filename,
      row.missingFields.length === 0 ? "Kyllä" : "Ei",
      row.missingFields.join(", "),
    ]
      .map(csvCell)
      .join(";"),
  )

  return `\uFEFF${[header.join(";"), ...lines].join("\r\n")}\r\n`
}
