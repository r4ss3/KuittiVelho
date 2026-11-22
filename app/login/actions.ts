"use server"

import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { takeToken } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { appOrigin, configuredSiteUrl } from "@/lib/billing"
import type { AuthFormState } from "@/app/login/auth-state"

function cleanEmail(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  if (email.length < 3 || email.length > 254) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

function cleanPassword(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null
  if (value.length < 8 || value.length > 72) return null
  return value
}

function cleanName(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null
  const name = value.normalize("NFKC").replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80)
  return name.length > 0 ? name : null
}

function cleanCode(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null
  const code = value.replace(/\D/g, "")
  return /^\d{6}$/.test(code) ? code : null
}

function siteOrigin(): string {
  try {
    return appOrigin(configuredSiteUrl())
  } catch {
    return "http://localhost:3000"
  }
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (
    lower.includes("invalid login credentials") ||
    lower.includes("email not confirmed") ||
    lower.includes("already registered") ||
    lower.includes("already been registered")
  ) {
    return "Sähköposti tai salasana on virheellinen."
  }
  if (lower.includes("password")) {
    return "Salasana ei kelpaa. Käytä vähintään 8 merkkiä."
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  }
  return "Kirjautuminen epäonnistui. Yritä uudelleen."
}

async function clientKey(): Promise<string> {
  const headerStore = await headers()
  const forwarded = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || headerStore.get("x-real-ip") || "local"
}

export async function authenticate(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const intent = formData.get("intent") === "signup" ? "signup" : "signin"
  const email = cleanEmail(formData.get("email"))
  const password = cleanPassword(formData.get("password"))
  const fullName = cleanName(formData.get("full_name"))

  if (!email) return { error: "Anna kelvollinen sähköpostiosoite.", notice: null, pendingEmail: null }
  if (!password) return { error: "Salasanassa on oltava 8–72 merkkiä.", notice: null, pendingEmail: null }
  if (intent === "signup" && !fullName) {
    return { error: "Anna nimesi.", notice: null, pendingEmail: null }
  }
  if (intent === "signup" && formData.get("terms") !== "on") {
    return { error: "Hyväksy käyttöehdot ja tietosuojaseloste.", notice: null, pendingEmail: null }
  }

  const key = await clientKey()
  if (!takeToken(`auth:${key}`, 8, 10 * 60_000)) {
    return { error: "Liian monta yritystä. Odota hetki ja yritä uudelleen.", notice: null, pendingEmail: null }
  }

  try {
    const supabase = await createClient()
    if (intent === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${siteOrigin()}/auth/callback`,
          data: { full_name: fullName ?? "" },
        },
      })
      if (error) {
        const lower = error.message.toLowerCase()
        if (lower.includes("already registered") || lower.includes("already been registered")) {
          return { error: null, notice: null, pendingEmail: email }
        }
        if (lower.includes("error sending confirmation email") || lower.includes("error sending magic link")) {
          return {
            error: "Vahvistuskoodin lähetys epäonnistui. Yritä hetken kuluttua.",
            notice: null,
            pendingEmail: null,
          }
        }
        return { error: mapAuthError(error.message), notice: null, pendingEmail: null }
      }
      if (!data.session) return { error: null, notice: null, pendingEmail: email }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error: "Sähköposti tai salasana on virheellinen.", notice: null, pendingEmail: null }
    }
  } catch {
    return { error: "Kirjautuminen ei ole juuri nyt käytettävissä.", notice: null, pendingEmail: null }
  }

  redirect("/tyopoyta")
}

export async function verifySignupCode(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = cleanEmail(formData.get("email"))
  const token = cleanCode(formData.get("code"))
  if (!email || !token) {
    return { error: "Anna sähköpostiin tullut 6-numeroinen koodi.", notice: null, pendingEmail: email }
  }

  const key = await clientKey()
  if (!takeToken(`auth-otp:${key}`, 8, 10 * 60_000)) {
    return {
      error: "Liian monta yritystä. Odota hetki ja yritä uudelleen.",
      notice: null,
      pendingEmail: email,
    }
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "signup" })
    if (error) {
      return { error: "Koodi ei kelpaa tai se on vanhentunut.", notice: null, pendingEmail: email }
    }
  } catch {
    return { error: "Vahvistus ei ole juuri nyt käytettävissä.", notice: null, pendingEmail: email }
  }

  redirect("/tyopoyta")
}

export async function resendSignupCode(emailInput: string): Promise<AuthFormState> {
  const email = cleanEmail(emailInput)
  if (!email) return { error: "Anna kelvollinen sähköpostiosoite.", notice: null, pendingEmail: null }

  const key = await clientKey()
  if (!takeToken(`auth-resend:${key}`, 3, 10 * 60_000)) {
    return { error: "Liian monta yritystä. Odota hetki ja yritä uudelleen.", notice: null, pendingEmail: email }
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${siteOrigin()}/auth/callback` },
    })
    if (error) {
      const lower = error.message.toLowerCase()
      if (lower.includes("rate limit") || lower.includes("too many")) {
        return { error: "Liian monta yritystä. Odota hetki ja yritä uudelleen.", notice: null, pendingEmail: email }
      }
      return { error: "Koodin lähetys epäonnistui. Yritä hetken kuluttua.", notice: null, pendingEmail: email }
    }
  } catch {
    return { error: "Koodin lähetys epäonnistui. Yritä hetken kuluttua.", notice: null, pendingEmail: email }
  }

  return { error: null, notice: "Uusi koodi on lähetetty.", pendingEmail: email }
}
