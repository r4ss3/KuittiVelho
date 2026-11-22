const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null
  const text = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
  if (text.length === 0 || text.length > max) return null
  return text
}

function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  if (email.length < 3 || email.length > 254 || !EMAIL_PATTERN.test(email)) return null
  return email
}

/** Finnish Y-tunnus written as 7 digits, a hyphen, and one digit. */
export function normalizeBusinessId(value: string): string | null {
  const compact = value
    .normalize("NFKC")
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, "-")
    .replace(/\s+/g, "")
  const match = /^(\d{7})-(\d)$/.exec(compact)
  if (!match) return null
  return `${match[1]}-${match[2]}`
}

export type BillingMethod = "email" | "einvoice"

export type LicenseOrderInput = {
  companyName: string
  businessId: string
  contactName: string
  contactEmail: string
  billingMethod: BillingMethod
  einvoiceAddress: string | null
  operatorCode: string | null
  reference: string | null
}

export type LicenseOrderFieldErrors = {
  companyName?: string
  businessId?: string
  contactName?: string
  contactEmail?: string
  billingMethod?: string
  einvoiceAddress?: string
  operatorCode?: string
  reference?: string
}

function billingMethod(value: unknown): BillingMethod | null {
  if (typeof value !== "string") return null
  const text = value.trim().toLowerCase()
  if (text === "email" || text === "sähköpostilasku" || text === "sahkopostilasku") return "email"
  if (text === "einvoice" || text === "ovt" || text.startsWith("verkkolasku")) return "einvoice"
  return null
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  let empty: unknown = undefined
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) continue
    const value = record[key]
    if (typeof value === "string" && value.trim().length > 0) return value
    if (empty === undefined && value != null) empty = value
  }
  return empty ?? null
}

function canonicalOrder(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null
  const record = body as Record<string, unknown>
  return {
    companyName: pick(record, ["companyName", "company_name"]),
    businessId: pick(record, ["businessId", "yTunnus", "y_tunnus"]),
    contactName: pick(record, ["contactName", "contact_name"]),
    contactEmail: pick(record, ["contactEmail", "email", "contact_email"]),
    billingMethod: pick(record, ["billingMethod", "billing_method"]),
    einvoiceAddress: pick(record, ["einvoiceAddress", "einvoice_address", "ovtAddress", "ovt_address"]),
    operatorCode: pick(record, ["operatorCode", "operator_code"]),
    reference: pick(record, ["reference"]),
  }
}

export function licenseOrderFieldErrors(input: {
  companyName: unknown
  businessId: unknown
  contactName: unknown
  contactEmail: unknown
  billingMethod: unknown
  einvoiceAddress: unknown
  operatorCode: unknown
  reference: unknown
}): LicenseOrderFieldErrors {
  const errors: LicenseOrderFieldErrors = {}
  const companyName = cleanText(input.companyName, 160)
  if (!companyName || companyName.length < 2) errors.companyName = "Anna yrityksen nimi."
  if (typeof input.businessId !== "string" || !normalizeBusinessId(input.businessId)) {
    errors.businessId = "Anna Y-tunnus muodossa 1234567-8."
  }
  const contactName = cleanText(input.contactName, 80)
  if (!contactName || contactName.length < 2) errors.contactName = "Anna yhteyshenkilön nimi."
  if (!cleanEmail(input.contactEmail)) errors.contactEmail = "Anna kelvollinen sähköpostiosoite."

  const method = billingMethod(input.billingMethod)
  if (!method) errors.billingMethod = "Valitse laskutustapa."

  if (method === "einvoice") {
    const address = cleanText(input.einvoiceAddress, 40)
    const operator = cleanText(input.operatorCode, 40)
    if (!address) errors.einvoiceAddress = "Anna verkkolaskuosoite (OVT)."
    if (!operator) errors.operatorCode = "Anna välittäjätunnus."
  } else if (input.einvoiceAddress != null && typeof input.einvoiceAddress !== "string") {
    errors.einvoiceAddress = "Verkkolaskuosoite ei kelpaa."
  }

  if (typeof input.reference === "string" && input.reference.trim().length > 0) {
    if (!cleanText(input.reference, 200)) errors.reference = "Lisätieto on liian pitkä."
  } else if (input.reference != null && typeof input.reference !== "string") {
    errors.reference = "Lisätieto ei kelpaa."
  }

  return errors
}

export function parseLicenseOrder(body: unknown): LicenseOrderInput | null {
  const record = canonicalOrder(body)
  if (!record) return null
  const errors = licenseOrderFieldErrors({
    companyName: record.companyName,
    businessId: record.businessId,
    contactName: record.contactName,
    contactEmail: record.contactEmail,
    billingMethod: record.billingMethod,
    einvoiceAddress: record.einvoiceAddress ?? null,
    operatorCode: record.operatorCode ?? null,
    reference: record.reference ?? null,
  })
  if (Object.keys(errors).length > 0) return null

  const companyName = cleanText(record.companyName, 160)
  const businessId = typeof record.businessId === "string" ? normalizeBusinessId(record.businessId) : null
  const contactName = cleanText(record.contactName, 80)
  const contactEmail = cleanEmail(record.contactEmail)
  const method = billingMethod(record.billingMethod)
  if (!companyName || !businessId || !contactName || !contactEmail || !method) return null

  const einvoiceAddress = method === "einvoice" ? cleanText(record.einvoiceAddress, 40) : null
  const operatorCode = method === "einvoice" ? cleanText(record.operatorCode, 40) : null
  const reference =
    typeof record.reference === "string" && record.reference.trim().length > 0
      ? cleanText(record.reference, 200)
      : null

  return {
    companyName,
    businessId,
    contactName,
    contactEmail,
    billingMethod: method,
    einvoiceAddress,
    operatorCode,
    reference,
  }
}
