import { NextResponse } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"

const OTP_TYPES = new Set<EmailOtpType>(["signup", "email", "invite", "magiclink", "email_change"])

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/"
  if (value.startsWith("/login")) return "/"
  return value
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const next = safeNextPath(url.searchParams.get("next"))
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const type = url.searchParams.get("type")

  try {
    const supabase = await createClient()

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(new URL(next, url.origin))
    }

    if (tokenHash && type && OTP_TYPES.has(type as EmailOtpType)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      })
      if (!error) return NextResponse.redirect(new URL(next, url.origin))
    }
  } catch {
    // Ohjaus kirjautumissivulle ilman palvelimen virheen yksityiskohtia.
  }

  const login = new URL("/login", url.origin)
  login.searchParams.set("error", "auth")
  return NextResponse.redirect(login)
}
