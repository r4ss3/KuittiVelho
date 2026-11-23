"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useActionState } from "react"
import { LockKeyhole, Mail } from "lucide-react"
import { initialAuthState } from "@/app/login/auth-state"
import { authenticate, resendSignupCode, verifySignupCode } from "@/app/login/actions"
import { createClient } from "@/lib/supabase/client"

function oauthCallbackUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_URL
  if (configured) {
    try {
      return `${new URL(configured).origin}/auth/callback`
    } catch {
      // Virheellinen osoite jätetään selaimen omaan originiin.
    }
  }
  return `${window.location.origin}/auth/callback`
}

export function LoginForm({ oauthError }: { oauthError: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [state, action, pending] = useActionState(authenticate, initialAuthState)
  const [verifyState, verifyAction, verifyPending] = useActionState(verifySignupCode, initialAuthState)
  const [oauthMessage, setOauthMessage] = useState<string | null>(
    oauthError ? "Kirjautuminen keskeytyi. Yritä uudelleen." : null,
  )
  const [oauthPending, setOauthPending] = useState(false)
  const [otpDismissed, setOtpDismissed] = useState(false)
  const [code, setCode] = useState("")
  const [cooldown, setCooldown] = useState(0)
  const [resendNote, setResendNote] = useState<string | null>(null)
  const [resendError, setResendError] = useState<string | null>(null)
  const [resendPending, setResendPending] = useState(false)
  const [ignoreVerifyError, setIgnoreVerifyError] = useState(true)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [seenAuth, setSeenAuth] = useState(state)
  if (state !== seenAuth) {
    setSeenAuth(state)
    if (state.pendingEmail) {
      setOtpDismissed(false)
      setCode("")
      setCooldown(60)
      setResendNote(null)
      setResendError(null)
      setIgnoreVerifyError(true)
    }
  }
  const otpEmail = state.pendingEmail ?? ""
  const showOtp = Boolean(state.pendingEmail) && !otpDismissed

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function startGoogle() {
    if (!termsAccepted) {
      setOauthMessage("Hyväksy käyttöehdot ja tietosuojaseloste jatkaaksesi.")
      return
    }
    setOauthMessage(null)
    setOauthPending(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: oauthCallbackUrl(),
          scopes: "email profile",
          queryParams: { access_type: "online", prompt: "select_account" },
        },
      })
      if (error) setOauthMessage("Kirjautuminen ei käynnistynyt. Tarkista palvelimen asetukset.")
    } catch {
      setOauthMessage("Kirjautuminen ei ole juuri nyt käytettävissä.")
    } finally {
      setOauthPending(false)
    }
  }

  async function resendCode() {
    if (cooldown > 0 || resendPending) return
    setResendPending(true)
    setResendNote(null)
    setResendError(null)
    try {
      const result = await resendSignupCode(otpEmail)
      if (result.error) setResendError(result.error)
      else {
        setResendNote(result.notice)
        setCooldown(60)
      }
    } catch {
      setResendError("Koodin lähetys epäonnistui. Yritä hetken kuluttua.")
    } finally {
      setResendPending(false)
    }
  }

  function changeEmail() {
    setOtpDismissed(true)
    setCode("")
    setResendNote(null)
    setResendError(null)
  }

  if (showOtp) {
    const verifyError = ignoreVerifyError ? null : verifyState.error
    return (
      <div className="panel p-6 sm:p-8">
        <h1 className="font-serif text-3xl tracking-tight">Vahvista sähköpostiosoitteesi</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Lähetimme 6-numeroisen koodin osoitteeseen</p>
        <p className="mt-1 font-medium break-all">{otpEmail}</p>

        <form
          action={verifyAction}
          className="mt-6 grid gap-4"
          onSubmit={() => setIgnoreVerifyError(false)}
        >
          <input type="hidden" name="email" value={otpEmail} />
          <label className="grid gap-2 text-sm font-medium">
            Vahvistuskoodi
            <input
              name="code"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              autoCorrect="off"
              spellCheck={false}
              maxLength={6}
              pattern="[0-9]{6}"
              required
              className="h-16 w-full rounded-xl border border-line bg-white pl-[0.5em] text-center text-3xl font-semibold tracking-[0.5em]"
            />
          </label>

          {verifyError ? (
            <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
              {verifyError}
            </p>
          ) : null}
          {resendError ? (
            <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
              {resendError}
            </p>
          ) : null}
          {resendNote ? (
            <p role="status" className="rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
              {resendNote}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={verifyPending || code.length !== 6}
            className="h-11 rounded-lg bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
          >
            {verifyPending ? "Tarkistetaan…" : "Vahvista koodi ja jatka →"}
          </button>
        </form>

        <div className="mt-4 grid gap-2 text-sm">
          <button
            type="button"
            onClick={() => void resendCode()}
            disabled={cooldown > 0 || resendPending}
            className="text-left text-forest underline-offset-4 hover:underline disabled:text-muted disabled:no-underline"
          >
            {resendPending
              ? "Lähetetään…"
              : cooldown > 0
                ? `Lähetä koodi uudelleen (${cooldown} s)`
                : "Lähetä koodi uudelleen"}
          </button>
          <button
            type="button"
            onClick={changeEmail}
            className="text-left text-forest underline-offset-4 hover:underline"
          >
            Vaihda sähköpostiosoite
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="panel p-6 sm:p-8">
      <h1 className="font-serif text-3xl tracking-tight">Kirjaudu KuittiVelhoon</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Pyydämme vain sähköpostin ja nimen. Emme pyydä pääsyä postilaatikkoon tai tiedostoihin.
      </p>

      <div className="mt-6 grid gap-3">
        <button
          type="button"
          onClick={() => void startGoogle()}
          disabled={pending || oauthPending}
          className="flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E2DDD5] bg-white font-medium hover:bg-paper disabled:opacity-60"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-paper text-sm font-semibold">
            G
          </span>
          {oauthPending ? "Siirrytään Googleen…" : "Jatka Google-tilillä"}
        </button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs tracking-wide text-muted uppercase">
        <span className="h-px flex-1 bg-line" />
        tai sähköpostilla
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={action} className="grid gap-4">
        <input type="hidden" name="intent" value={mode} />
        <label className="flex items-start gap-3 text-sm leading-6">
          <input
            type="checkbox"
            name="terms"
            checked={termsAccepted}
            onChange={(event) => setTermsAccepted(event.target.checked)}
            required={mode === "signup"}
            className="mt-1 accent-forest"
          />
          <span>
            Hyväksyn{" "}
            <Link href="/kayttoehdot" className="text-forest underline-offset-4 hover:underline">
              käyttöehdot
            </Link>{" "}
            ja{" "}
            <Link href="/tietosuoja" className="text-forest underline-offset-4 hover:underline">
              tietosuojaselosteen
            </Link>
            . Palvelu on tarkoitettu yrityksille ja vähintään 18-vuotiaille.
          </span>
        </label>
        {mode === "signup" ? (
          <label className="grid gap-1 text-sm font-medium">
            Nimi
            <input
              name="full_name"
              autoComplete="name"
              required
              maxLength={80}
              className="h-11 rounded-xl border border-line bg-white px-3 font-normal"
            />
          </label>
        ) : null}
        <label className="grid gap-1 text-sm font-medium">
          Sähköposti
          <span className="relative">
            <Mail className="pointer-events-none absolute top-3 left-3 size-4 text-muted" aria-hidden="true" />
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              defaultValue={otpEmail}
              className="h-11 w-full rounded-xl border border-line bg-white pr-3 pl-10 font-normal"
            />
          </span>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Salasana
          <span className="relative">
            <LockKeyhole
              className="pointer-events-none absolute top-3 left-3 size-4 text-muted"
              aria-hidden="true"
            />
            <input
              name="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={72}
              className="h-11 w-full rounded-xl border border-line bg-white pr-3 pl-10 font-normal"
            />
          </span>
          <span className="font-normal text-muted">Vähintään 8 merkkiä.</span>
        </label>

        {state.error ? (
          <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        {state.notice ? (
          <p role="status" className="rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
            {state.notice}
          </p>
        ) : null}
        {oauthMessage ? (
          <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
            {oauthMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending || oauthPending}
          className="h-11 rounded-lg bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
        >
          {pending ? "Odota…" : mode === "signup" ? "Luo tili" : "Kirjaudu sisään"}
        </button>
      </form>

      <button
        type="button"
        className="mt-4 text-sm text-forest underline-offset-4 hover:underline"
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
      >
        {mode === "signin" ? "Eikö sinulla ole tiliä? Luo tili" : "Onko sinulla jo tili? Kirjaudu sisään"}
      </button>
    </div>
  )
}
