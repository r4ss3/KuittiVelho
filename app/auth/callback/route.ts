import { NextResponse } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { configuredSiteUrl, safeNextPath, trustedOrigin } from "@/lib/billing"
import { takeToken } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

const OTP_TYPES = new Set<EmailOtpType>(["signup", "email", "invite", "magiclink", "email_change"])

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "local"
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const origin = trustedOrigin(request, configuredSiteUrl())
  const next = safeNextPath(url.searchParams.get("next"))
  if (!takeToken(`auth-callback:${clientKey(request)}`, 20, 10 * 60_000)) {
    return NextResponse.redirect(new URL("/login?error=auth", origin))
  }
  const code = url.searchParams.get("code")
  const tokenHash = url.searchParams.get("token_hash")
  const type = url.searchParams.get("type")

  try {
    const supabase = await createClient()

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) return NextResponse.redirect(new URL(next, origin))
    }

    if (tokenHash && type && OTP_TYPES.has(type as EmailOtpType)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      })
      if (!error) return NextResponse.redirect(new URL(next, origin))
    }
  } catch {
    // Ohjaus kirjautumissivulle ilman palvelimen virheen yksityiskohtia.
  }

  const login = new URL("/login", origin)
  login.searchParams.set("error", "auth")
  return NextResponse.redirect(login)
}
