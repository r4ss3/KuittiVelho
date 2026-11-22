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

  if (!email) return { error: "Anna kelvollinen sähköpostiosoite.", notice: null }
  if (!password) return { error: "Salasanassa on oltava 8–72 merkkiä.", notice: null }
  if (intent === "signup" && !fullName) return { error: "Anna nimesi.", notice: null }

  const key = await clientKey()
  if (!takeToken(`auth:${key}`, 8, 10 * 60_000)) {
    return { error: "Liian monta yritystä. Odota hetki ja yritä uudelleen.", notice: null }
  }

  try {
    const supabase = await createClient()
    if (intent === "signup") {
      let origin = "http://localhost:3000"
      try {
        origin = appOrigin(configuredSiteUrl())
      } catch {
        origin = "http://localhost:3000"
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
          data: { full_name: fullName ?? "" },
        },
      })
      if (error) {
        const lower = error.message.toLowerCase()
        if (lower.includes("already registered") || lower.includes("already been registered")) {
          return {
            error: null,
            notice: "Jos osoite on vapaa, lähetimme vahvistuslinkin sähköpostiisi.",
          }
        }
        return { error: mapAuthError(error.message), notice: null }
      }
      if (!data.session) {
        return {
          error: null,
          notice: "Jos osoite on vapaa, lähetimme vahvistuslinkin sähköpostiisi.",
        }
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error: "Sähköposti tai salasana on virheellinen.", notice: null }
    }
  } catch {
    return { error: "Kirjautuminen ei ole juuri nyt käytettävissä.", notice: null }
  }

  redirect("/tyopoyta")
}
