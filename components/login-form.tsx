"use client"

import { useState } from "react"
import { useActionState } from "react"
import { LockKeyhole, Mail } from "lucide-react"
import { initialAuthState } from "@/app/login/auth-state"
import { authenticate } from "@/app/login/actions"
import { createClient } from "@/lib/supabase/client"

type Provider = "google" | "azure"

function oauthCallbackUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_URL
  if (configured) {
    try {
      return `${new URL(configured).origin}/auth/callback`
    } catch {
      // Virheellinen osoite jätetään selaimen omaan originiiin.
    }
  }
  return `${window.location.origin}/auth/callback`
}

export function LoginForm({ oauthError }: { oauthError: boolean }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [state, action, pending] = useActionState(authenticate, initialAuthState)
  const [oauthMessage, setOauthMessage] = useState<string | null>(
    oauthError ? "Kirjautuminen keskeytyi. Yritä uudelleen." : null,
  )
  const [oauthPending, setOauthPending] = useState<Provider | null>(null)

  async function startOAuth(provider: Provider) {
    setOauthMessage(null)
    setOauthPending(provider)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: oauthCallbackUrl(),
          scopes: "email profile",
          queryParams:
            provider === "google"
              ? { access_type: "online", prompt: "select_account" }
              : { prompt: "select_account" },
        },
      })
      if (error) setOauthMessage("Kirjautuminen ei käynnistynyt. Tarkista palvelimen asetukset.")
    } catch {
      setOauthMessage("Kirjautuminen ei ole juuri nyt käytettävissä.")
    } finally {
      setOauthPending(null)
    }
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
          onClick={() => startOAuth("google")}
          disabled={pending || oauthPending !== null}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white font-medium hover:bg-paper disabled:opacity-60"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-paper text-sm font-semibold">
            G
          </span>
          {oauthPending === "google" ? "Siirrytään Googleen…" : "Jatka Google-tilillä"}
        </button>
        <button
          type="button"
          onClick={() => startOAuth("azure")}
          disabled={pending || oauthPending !== null}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white font-medium hover:bg-paper disabled:opacity-60"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-paper text-sm font-semibold">
            M
          </span>
          {oauthPending === "azure" ? "Siirrytään Microsoftiin…" : "Jatka Microsoft-tilillä"}
        </button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs tracking-wide text-muted uppercase">
        <span className="h-px flex-1 bg-line" />
        tai sähköpostilla
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={action} noValidate className="grid gap-4">
        <input type="hidden" name="intent" value={mode} />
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
          disabled={pending || oauthPending !== null}
          className="h-12 rounded-xl bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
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
