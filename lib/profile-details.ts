import { normalizeBusinessId } from "@/lib/license-order"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function cleanLine(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null
  const text = value
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
  if (text.length === 0 || text.length > max) return null
  return text
}

export type ProfileDetails = {
  fullName: string
  companyName: string | null
  businessId: string | null
}

export type ProfileFieldErrors = {
  fullName?: string
  companyName?: string
  businessId?: string
}

export function profileFieldErrors(input: {
  fullName: unknown
  companyName: unknown
  businessId: unknown
}): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {}
  const fullName = cleanLine(input.fullName, 80)
  if (!fullName || fullName.length < 2) errors.fullName = "Anna koko nimi."

  if (input.companyName == null || (typeof input.companyName === "string" && input.companyName.trim() === "")) {
    // Valinnainen kenttä saa olla tyhjä.
  } else if (typeof input.companyName !== "string" || !cleanLine(input.companyName, 160)) {
    errors.companyName = "Yrityksen nimi on liian pitkä."
  } else if (cleanLine(input.companyName, 160)!.length < 2) {
    errors.companyName = "Anna yrityksen nimi tai jätä kenttä tyhjäksi."
  }

  if (input.businessId == null || (typeof input.businessId === "string" && input.businessId.trim() === "")) {
    // Valinnainen Y-tunnus saa olla tyhjä.
  } else if (typeof input.businessId !== "string" || !normalizeBusinessId(input.businessId)) {
    errors.businessId = "Anna Y-tunnus muodossa 1234567-8."
  }

  return errors
}

export function parseProfileDetails(body: unknown): { ok: true; value: ProfileDetails } | { ok: false; fields: ProfileFieldErrors } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      fields: { fullName: "Anna koko nimi." },
    }
  }
  const record = body as Record<string, unknown>
  const fields = profileFieldErrors({
    fullName: record.fullName ?? record.full_name,
    companyName: record.companyName ?? record.company_name ?? "",
    businessId: record.businessId ?? record.business_id ?? record.yTunnus ?? "",
  })
  if (Object.keys(fields).length > 0) return { ok: false, fields }

  const fullName = cleanLine(record.fullName ?? record.full_name, 80)!
  const companyRaw = record.companyName ?? record.company_name ?? ""
  const businessRaw = record.businessId ?? record.business_id ?? record.yTunnus ?? ""
  return {
    ok: true,
    value: {
      fullName,
      companyName: typeof companyRaw === "string" && companyRaw.trim() ? cleanLine(companyRaw, 160) : null,
      businessId: typeof businessRaw === "string" && businessRaw.trim() ? normalizeBusinessId(businessRaw) : null,
    },
  }
}

export function parseNewEmail(
  value: unknown,
  current: string | null,
): { ok: true; email: string } | { ok: false; error: string } {
  if (typeof value !== "string") return { ok: false, error: "Anna kelvollinen sähköpostiosoite." }
  const email = value.trim().toLowerCase()
  if (email.length < 3 || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Anna kelvollinen sähköpostiosoite." }
  }
  if (current && email === current.trim().toLowerCase()) {
    return { ok: false, error: "Uusi osoite on sama kuin nykyinen." }
  }
  return { ok: true, email }
}

export const EMAIL_SEND_LIMIT_MESSAGE =
  "Sähköpostien lähetysraja täyttyi hetkellisesti. Odota hetki ja yritä uudelleen."

export const EMAIL_LINKS_SENT_MESSAGE =
  "Vahvistuslinkit on lähetetty. Tarkista uusi sähköpostiosoite ja nykyinen osoite."

export const PASSWORD_CHANGED_MESSAGE = "Salasana vaihdettu onnistuneesti!"

export function isGoogleOnlyAccount(user: {
  app_metadata?: { provider?: unknown } | null
  identities?: Array<{ provider?: unknown }> | null
}): boolean {
  if (user.app_metadata?.provider !== "google") return false
  return !(user.identities ?? []).some((identity) => identity.provider === "email")
}

export function isAuthRateLimit(message: string, status?: number): boolean {
  if (status === 429) return true
  const lower = message.toLowerCase()
  return lower.includes("rate limit") || lower.includes("too many")
}

export function parseAuthCode(value: unknown): string | null {
  if (typeof value !== "string") return null
  const code = value.replace(/\D/g, "")
  return /^\d{6}$/.test(code) ? code : null
}

export function parsePasswordChange(
  password: unknown,
  confirm: unknown,
): { ok: true; password: string } | { ok: false; error: string } {
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return { ok: false, error: "Salasanassa on oltava 8–72 merkkiä." }
  }
  if (typeof confirm !== "string" || confirm !== password) {
    return { ok: false, error: "Salasanat eivät täsmää." }
  }
  return { ok: true, password }
}

export function mapAccountUpdateError(message: string, kind: "email" | "password"): string {
  const lower = message.toLowerCase()
  if (isAuthRateLimit(message)) {
    return kind === "email" ? EMAIL_SEND_LIMIT_MESSAGE : "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  }
  if (lower.includes("already") && (lower.includes("registered") || lower.includes("exists"))) {
    return "Sähköpostiosoite on jo käytössä."
  }
  if (lower.includes("session")) return "Kirjaudu uudelleen ja yritä sitten uudestaan."
  if (
    kind === "password" &&
    (lower.includes("nonce") || lower.includes("otp") || lower.includes("token") || lower.includes("reauth"))
  ) {
    return "Koodi ei kelpaa tai se on vanhentunut."
  }
  if (kind === "password" && (lower.includes("different") || lower.includes("same password"))) {
    return "Uuden salasanan on erottava nykyisestä."
  }
  if (kind === "password" && lower.includes("password")) {
    return "Salasana ei kelpaa. Käytä 8–72 merkkiä."
  }
  if (kind === "email") return "Sähköpostin vaihto ei onnistunut. Yritä hetken kuluttua."
  return "Salasanan vaihto ei onnistunut. Yritä hetken kuluttua."
}
