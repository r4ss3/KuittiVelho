import ExcelJS from "exceljs"
import { alignAccountingCategory, asExpenseCategory, asPaymentMethod, asVatRate, vatRateNumber } from "@/lib/accounting"
import { formatFiDate, type SummaryRow } from "@/lib/csv"

const HEADERS = [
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
] as const

const CURRENCY = '#,##0.00 "€"'
const PERCENT = "0.0%"
const HEADER = "FF113227"
const STRIPE = "FFFAF8F5"
const TOTAL = "FFE7EFEA"
const LINE = "FFD9D1C7"
const INK = "FF113227"

const thin = { style: "thin" as const, color: { argb: LINE } }
const border: Partial<ExcelJS.Borders> = { top: thin, right: thin, bottom: thin, left: thin }

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function currencyLength(value: number): number {
  const negative = value < 0
  const [whole, fraction] = Math.abs(value).toFixed(2).split(".")
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return (negative ? 1 : 0) + grouped.length + 1 + fraction.length + 2
}

function displayLength(value: ExcelJS.CellValue, numFmt?: string): number {
  if (value == null) return 0
  if (typeof value === "object" && "formula" in value) {
    return displayLength(value.result ?? null, numFmt)
  }
  if (typeof value === "number") {
    if (numFmt === PERCENT) return `${(value * 100).toFixed(1)}%`.length
    if (numFmt === CURRENCY) return currencyLength(value)
    return String(value).length
  }
  if (value instanceof Date) return 10
  return String(value).length
}

function textValue(value: string): string {
  return value
}

export async function buildSummaryWorkbook(rows: SummaryRow[]): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "KuittiVelho"
  workbook.calcProperties.fullCalcOnLoad = true
  const sheet = workbook.addWorksheet("Yhteenveto", {
    views: [{ state: "frozen", ySplit: 1 }],
  })

  HEADERS.forEach((header, index) => {
    const cell = sheet.getCell(1, index + 1)
    cell.value = header
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER } }
    cell.alignment = { vertical: "middle" }
    cell.border = border
  })
  sheet.getRow(1).height = 22

  rows.forEach((row, index) => {
    const excelRow = index + 2
    const line = sheet.getRow(excelRow)
    const vatRate = asVatRate(row.vatRate)
    const parsedCategory = asExpenseCategory(row.kululaji)
    const category = parsedCategory
      ? alignAccountingCategory(parsedCategory, row.date, vatRate)
      : row.kululaji
    const rate = vatRateNumber(vatRate)
    const net = row.netAmount
    const vatFromRate = net !== null && rate !== null ? roundMoney(net * rate) : null
    const totalFromParts =
      net !== null && (vatFromRate !== null || row.vatAmount !== null)
        ? roundMoney(net + (vatFromRate ?? row.vatAmount ?? 0))
        : null
    const values: ExcelJS.CellValue[] = [
      textValue(row.voucher),
      textValue(formatFiDate(row.date)),
      textValue(row.vendor ?? ""),
      textValue(row.selite ?? ""),
      textValue(category ?? ""),
      net,
      rate ?? (row.vatRate ?? ""),
      vatFromRate !== null
        ? { formula: `ROUND(F${excelRow}*G${excelRow}, 2)`, result: vatFromRate }
        : row.vatAmount,
      net !== null && (vatFromRate !== null || row.vatAmount !== null)
        ? { formula: `F${excelRow}+H${excelRow}`, result: totalFromParts ?? undefined }
        : row.amount,
      textValue(asPaymentMethod(row.paymentMethod)),
      textValue(row.filename),
      textValue(row.missingFields.length === 0 ? "Kyllä" : "Ei"),
      textValue(row.missingFields.join(", ")),
    ]

    values.forEach((value, column) => {
      const cell = line.getCell(column + 1)
      cell.value = value
      cell.border = border
      cell.font = { color: { argb: INK }, size: 11 }
      if (excelRow % 2 === 0) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: STRIPE } }
      }
      if (column === 5 || column === 7 || column === 8) cell.numFmt = CURRENCY
      if (column === 6 && typeof value === "number") cell.numFmt = PERCENT
    })
  })

  const lastDataRow = Math.max(2, rows.length + 1)
  const totalRowNumber = rows.length + 3
  const total = sheet.getRow(totalRowNumber)
  const summary: { column: number; value: ExcelJS.CellValue; numFmt?: string }[] = [
    { column: 1, value: "YHTEENSÄ" },
    { column: 6, value: { formula: `SUM(F2:F${lastDataRow})` }, numFmt: CURRENCY },
    { column: 8, value: { formula: `SUM(H2:H${lastDataRow})` }, numFmt: CURRENCY },
    { column: 9, value: { formula: `SUM(I2:I${lastDataRow})` }, numFmt: CURRENCY },
  ]
  for (let column = 1; column <= HEADERS.length; column += 1) {
    const cell = total.getCell(column)
    cell.border = border
    cell.font = { bold: true, color: { argb: INK }, size: 11 }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TOTAL } }
  }
  for (const item of summary) {
    const cell = total.getCell(item.column)
    cell.value = item.value
    if (item.numFmt) cell.numFmt = item.numFmt
  }

  const lastFilterRow = rows.length > 0 ? lastDataRow : 1
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: lastFilterRow, column: HEADERS.length },
  }

  HEADERS.forEach((header, index) => {
    let longest = header.length
    for (let rowNumber = 1; rowNumber <= totalRowNumber; rowNumber += 1) {
      const cell = sheet.getRow(rowNumber).getCell(index + 1)
      longest = Math.max(longest, displayLength(cell.value, cell.numFmt))
    }
    sheet.getColumn(index + 1).width = Math.min(255, Math.max(14, longest + 5))
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer)
}
