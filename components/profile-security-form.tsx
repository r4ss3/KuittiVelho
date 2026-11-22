"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  EMAIL_LINKS_SENT_MESSAGE,
  EMAIL_SEND_LIMIT_MESSAGE,
  PASSWORD_CHANGED_MESSAGE,
  parsePasswordChange,
} from "@/lib/profile-details"

const inputClass = "h-11 rounded-xl border border-line bg-white px-3 font-normal"

function emailFallback(status: number): string {
  if (status === 429) return EMAIL_SEND_LIMIT_MESSAGE
  if (status === 401) return "Kirjaudu uudelleen ja yritä sitten uudestaan."
  if (status === 403) return "Pyyntö ei lähtenyt. Päivitä sivu ja yritä uudelleen."
  return "Sähköpostin vaihto ei onnistunut. Yritä hetken kuluttua."
}

function passwordFallback(status: number): string {
  if (status === 429) return EMAIL_SEND_LIMIT_MESSAGE
  if (status === 401) return "Kirjaudu uudelleen ja yritä sitten uudestaan."
  if (status === 403) return "Pyyntö ei lähtenyt. Päivitä sivu ja yritä uudelleen."
  return "Salasanan vaihto ei onnistunut. Yritä hetken kuluttua."
}

export function ProfileSecurityForm({ email, googleOnly }: { email: string; googleOnly: boolean }) {
  const [nextEmail, setNextEmail] = useState("")
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailNotice, setEmailNotice] = useState<string | null>(null)
  const [emailPending, setEmailPending] = useState(false)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [code, setCode] = useState("")
  const [awaitingCode, setAwaitingCode] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const [passwordPending, setPasswordPending] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (emailPending) return
    setEmailPending(true)
    setEmailError(null)
    setEmailNotice(null)
    try {
      const response = await fetch("/api/profile/email", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: nextEmail }),
      })
      const payload = (await response.json().catch(() => null)) as { message?: string } | null
      if (!response.ok) {
        setEmailError(
          response.status === 429 ? EMAIL_SEND_LIMIT_MESSAGE : payload?.message || emailFallback(response.status),
        )
        return
      }
      setEmailNotice(payload?.message || EMAIL_LINKS_SENT_MESSAGE)
      setNextEmail("")
    } catch {
      setEmailError("Sähköpostin vaihto ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      setEmailPending(false)
    }
  }

  async function sendPasswordCode() {
    const response = await fetch("/api/profile/password", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "code" }),
    })
    const payload = (await response.json().catch(() => null)) as { message?: string } | null
    if (!response.ok) {
      setPasswordError(
        response.status === 429 ? EMAIL_SEND_LIMIT_MESSAGE : payload?.message || passwordFallback(response.status),
      )
      return false
    }
    setAwaitingCode(true)
    setCode("")
    setCooldown(60)
    return true
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordPending) return
    const parsed = parsePasswordChange(password, confirm)
    if (!parsed.ok) {
      setPasswordError(parsed.error)
      setPasswordNotice(null)
      return
    }
    setPasswordPending(true)
    setPasswordError(null)
    setPasswordNotice(null)
    try {
      await sendPasswordCode()
    } catch {
      setPasswordError("Vahvistuskoodin lähetys epäonnistui. Yritä hetken kuluttua.")
    } finally {
      setPasswordPending(false)
    }
  }

  async function resendCode() {
    if (passwordPending || cooldown > 0) return
    setPasswordPending(true)
    setPasswordError(null)
    try {
      await sendPasswordCode()
    } catch {
      setPasswordError("Vahvistuskoodin lähetys epäonnistui. Yritä hetken kuluttua.")
    } finally {
      setPasswordPending(false)
    }
  }

  async function confirmPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordPending || code.length !== 6) return
    setPasswordPending(true)
    setPasswordError(null)
    setPasswordNotice(null)
    try {
      const response = await fetch("/api/profile/password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", password, confirm, nonce: code }),
      })
      const payload = (await response.json().catch(() => null)) as { message?: string } | null
      if (!response.ok) {
        setPasswordError(payload?.message || passwordFallback(response.status))
        return
      }
      setPassword("")
      setConfirm("")
      setCode("")
      setAwaitingCode(false)
      setCooldown(0)
      setPasswordNotice(payload?.message || PASSWORD_CHANGED_MESSAGE)
    } catch {
      setPasswordError("Salasanan vaihto ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      setPasswordPending(false)
    }
  }

  function cancelCode() {
    setAwaitingCode(false)
    setCode("")
    setPasswordError(null)
    setCooldown(0)
  }

  return (
    <section className="panel grid gap-8 p-6 sm:p-8">
      <div>
        <h2 className="font-serif text-2xl tracking-tight">Kirjautuminen ja tietoturva</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Nykyinen osoite: <span className="font-medium break-all text-ink">{email || "—"}</span>
        </p>
      </div>

      {googleOnly ? (
        <p className="rounded-xl border border-line bg-paper px-4 py-3 text-sm leading-6">
          Olet kirjautunut Google-tilillä. Sähköpostiosoite ja salasana hallinnoidaan suoraan Google-tilisi kautta.
        </p>
      ) : (
        <>
          <form onSubmit={changeEmail} className="grid gap-3" noValidate>
            <h3 className="text-sm font-semibold">Vaihda sähköpostiosoite</h3>
            <label className="grid gap-1 text-sm font-medium" htmlFor="nextEmail">
              Uusi sähköpostiosoite
              <input
                id="nextEmail"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={nextEmail}
                maxLength={254}
                required
                onChange={(event) => setNextEmail(event.target.value)}
                className={inputClass}
              />
            </label>
            {emailError ? (
              <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
                {emailError}
              </p>
            ) : null}
            {emailNotice ? (
              <p role="status" className="rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
                {emailNotice}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={emailPending}
              className="inline-flex h-11 items-center justify-center justify-self-start rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
            >
              {emailPending ? "Lähetetään…" : "Lähetä vahvistus"}
            </button>
          </form>

          {awaitingCode ? (
            <form onSubmit={confirmPassword} className="grid gap-3 border-t border-line pt-6" noValidate>
              <h3 className="text-sm font-semibold">Vahvista salasanan vaihto</h3>
              <p className="text-sm leading-6 text-muted">
                Lähetimme 6-numeroisen vahvistuskoodin osoitteeseen {email || "—"}. Syötä koodi alle vahvistaaksesi
                salasanan vaihdon.
              </p>
              <label className="grid gap-2 text-sm font-medium" htmlFor="passwordCode">
                Vahvistuskoodi
                <input
                  id="passwordCode"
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
                  className="h-16 w-full rounded-xl border border-line bg-white pl-[0.5em] text-center font-mono text-3xl font-semibold tracking-[0.5em]"
                />
              </label>
              {passwordError ? (
                <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
                  {passwordError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={passwordPending || code.length !== 6}
                className="h-12 rounded-xl bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
              >
                {passwordPending ? "Tallennetaan…" : "Vahvista ja tallenna uusi salasana →"}
              </button>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void resendCode()}
                  disabled={passwordPending || cooldown > 0}
                  className="h-11 rounded-full border border-line px-4 text-sm font-semibold hover:bg-paper disabled:opacity-60"
                >
                  {cooldown > 0 ? `Lähetä koodi uudelleen (${cooldown} s)` : "Lähetä koodi uudelleen"}
                </button>
                <button
                  type="button"
                  onClick={cancelCode}
                  className="h-11 rounded-full border border-line px-4 text-sm font-semibold hover:bg-paper"
                >
                  Peruuta
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={changePassword} className="grid gap-3 border-t border-line pt-6" noValidate>
              <h3 className="text-sm font-semibold">Vaihda salasana</h3>
              <label className="grid gap-1 text-sm font-medium" htmlFor="newPassword">
                Uusi salasana
                <input
                  id="newPassword"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  value={password}
                  required
                  onChange={(event) => setPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium" htmlFor="confirmPassword">
                Vahvista uusi salasana
                <input
                  id="confirmPassword"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  value={confirm}
                  required
                  onChange={(event) => setConfirm(event.target.value)}
                  className={inputClass}
                />
              </label>
              <p className="text-sm text-muted">Vähintään 8 merkkiä.</p>
              {passwordError ? (
                <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
                  {passwordError}
                </p>
              ) : null}
              {passwordNotice ? (
                <p role="status" className="rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
                  {passwordNotice}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={passwordPending}
                className="inline-flex h-11 items-center justify-center justify-self-start rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
              >
                {passwordPending ? "Lähetetään…" : "Vaihda salasana"}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  )
}
