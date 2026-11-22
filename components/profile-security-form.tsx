"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

const inputClass = "h-11 rounded-xl border border-line bg-white px-3 font-normal"

function fallback(status: number): string {
  if (status === 429) return "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  if (status === 401) return "Kirjaudu uudelleen ja yritä sitten uudestaan."
  if (status === 403) return "Pyyntö ei lähtenyt. Päivitä sivu ja yritä uudelleen."
  return "Muutos ei onnistunut. Yritä hetken kuluttua."
}

export function ProfileSecurityForm({ email }: { email: string }) {
  const router = useRouter()
  const [nextEmail, setNextEmail] = useState("")
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailNotice, setEmailNotice] = useState<string | null>(null)
  const [emailPending, setEmailPending] = useState(false)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const [passwordPending, setPasswordPending] = useState(false)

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
        setEmailError(payload?.message || fallback(response.status))
        return
      }
      setEmailNotice(payload?.message || "Vahvistuslinkki lähetetty uuteen sähköpostiosoitteeseesi")
      setNextEmail("")
      router.refresh()
    } catch {
      setEmailError("Sähköpostin vaihto ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      setEmailPending(false)
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (passwordPending) return
    setPasswordPending(true)
    setPasswordError(null)
    setPasswordNotice(null)
    try {
      const response = await fetch("/api/profile/password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirm }),
      })
      const payload = (await response.json().catch(() => null)) as { message?: string } | null
      if (!response.ok) {
        setPasswordError(payload?.message || fallback(response.status))
        return
      }
      setPassword("")
      setConfirm("")
      setPasswordNotice(payload?.message || "Salasana on vaihdettu.")
    } catch {
      setPasswordError("Salasanan vaihto ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      setPasswordPending(false)
    }
  }

  return (
    <section className="panel grid gap-8 p-6 sm:p-8">
      <div>
        <h2 className="font-serif text-2xl tracking-tight">Kirjautuminen ja tietoturva</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Nykyinen osoite: <span className="font-medium text-ink">{email || "—"}</span>
        </p>
      </div>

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
          {passwordPending ? "Vaihdetaan…" : "Vaihda salasana"}
        </button>
      </form>
    </section>
  )
}
