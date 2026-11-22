"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

const inputClass = "h-11 rounded-xl border border-line bg-white px-3 font-normal"

type FieldErrors = {
  fullName?: string | null
  companyName?: string | null
  businessId?: string | null
}

function messageFor(status: number, code?: string): string {
  if (code === "SCHEMA") {
    return "Tallennus ei onnistu, ennen kuin tietokantaan on lisätty yrityksen kentät. Aja supabase_schema.sql uudelleen."
  }
  if (status === 429) return "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  if (status === 401) return "Kirjaudu uudelleen ja yritä sitten uudestaan."
  if (status === 403) return "Tallennus ei lähtenyt. Päivitä sivu ja yritä uudelleen."
  return "Tallennus ei onnistunut. Yritä hetken kuluttua."
}

export function ProfileDetailsForm({
  fullName,
  companyName,
  businessId,
}: {
  fullName: string
  companyName: string
  businessId: string
}) {
  const router = useRouter()
  const [name, setName] = useState(fullName)
  const [company, setCompany] = useState(companyName)
  const [business, setBusiness] = useState(businessId)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setSaved(false)
    setFormError(null)
    setErrors({})
    try {
      const response = await fetch("/api/profile/update", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name,
          companyName: company,
          businessId: business,
        }),
      })
      const payload = (await response.json().catch(() => null)) as
        | (FieldErrors & { error?: string })
        | null
      if (!response.ok) {
        setErrors({
          fullName: payload?.fullName ?? null,
          companyName: payload?.companyName ?? null,
          businessId: payload?.businessId ?? null,
        })
        if (!payload?.fullName && !payload?.companyName && !payload?.businessId) {
          setFormError(messageFor(response.status, payload?.error))
        }
        return
      }
      setSaved(true)
      router.refresh()
    } catch {
      setFormError("Tallennus ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} className="panel grid gap-4 p-6 sm:p-8" noValidate>
      <div>
        <h2 className="font-serif text-2xl tracking-tight">Omat ja yrityksen tiedot</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Yrityksen nimi ja Y-tunnus ovat valinnaisia. Niitä ei näytetä muille käyttäjille.
        </p>
      </div>
      <label className="grid gap-1 text-sm font-medium" htmlFor="fullName">
        Koko nimi
        <input
          id="fullName"
          name="fullName"
          autoComplete="name"
          value={name}
          maxLength={80}
          required
          aria-invalid={errors.fullName ? true : undefined}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
        {errors.fullName ? <span className="font-normal text-danger">{errors.fullName}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium" htmlFor="companyName">
        Yrityksen nimi <span className="font-normal text-muted">(valinnainen)</span>
        <input
          id="companyName"
          name="companyName"
          autoComplete="organization"
          value={company}
          maxLength={160}
          aria-invalid={errors.companyName ? true : undefined}
          onChange={(event) => setCompany(event.target.value)}
          className={inputClass}
        />
        {errors.companyName ? <span className="font-normal text-danger">{errors.companyName}</span> : null}
      </label>
      <label className="grid gap-1 text-sm font-medium" htmlFor="businessId">
        Y-tunnus <span className="font-normal text-muted">(valinnainen)</span>
        <input
          id="businessId"
          name="businessId"
          autoComplete="off"
          spellCheck={false}
          placeholder="1234567-8"
          value={business}
          maxLength={20}
          aria-invalid={errors.businessId ? true : undefined}
          onChange={(event) => setBusiness(event.target.value)}
          className={inputClass}
        />
        {errors.businessId ? <span className="font-normal text-danger">{errors.businessId}</span> : null}
      </label>
      {formError ? (
        <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
          Tiedot tallennettu.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center justify-center rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
      >
        {pending ? "Tallennetaan…" : "Tallenna tiedot"}
      </button>
    </form>
  )
}
