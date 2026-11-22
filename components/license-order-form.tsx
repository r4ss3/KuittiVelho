"use client"

import { useState, type FormEvent, type MouseEvent } from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { licenseOrderFieldErrors, type LicenseOrderFieldErrors } from "@/lib/license-order"

type BillingMethod = "email" | "einvoice"

const EMPTY_ERRORS: LicenseOrderFieldErrors = {}

function orderErrorMessage(status: number, code?: string): string {
  if (code === "SCHEMA") {
    return "Tilaus ei tallentunut, koska tietokannasta puuttuu license_orders-taulu. Aja supabase_schema.sql uudelleen."
  }
  if (status === 429) return "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  if (status === 400 || status === 413) return "Tarkista pakolliset kentät."
  if (status === 403) return "Tilaus ei lähtenyt. Päivitä sivu ja yritä uudelleen."
  if (status === 503) return "Tilaus ei ole juuri nyt käytettävissä."
  return "Tilauksen lähetys epäonnistui. Yritä hetken kuluttua."
}

export function LicenseOrderForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const [companyName, setCompanyName] = useState("")
  const [businessId, setBusinessId] = useState("")
  const [contactName, setContactName] = useState("")
  const [contactEmail, setContactEmail] = useState(defaultEmail)
  const [billingMethod, setBillingMethod] = useState<BillingMethod>("email")
  const [einvoiceAddress, setEinvoiceAddress] = useState("")
  const [operatorCode, setOperatorCode] = useState("")
  const [reference, setReference] = useState("")
  const [errors, setErrors] = useState<LicenseOrderFieldErrors>(EMPTY_ERRORS)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement> | MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    if (pending) return

    const typedBusinessId = businessId.trim()
    const nextErrors = licenseOrderFieldErrors({
      companyName,
      businessId: typedBusinessId,
      contactName,
      contactEmail,
      billingMethod,
      einvoiceAddress: billingMethod === "einvoice" ? einvoiceAddress : null,
      operatorCode: billingMethod === "einvoice" ? operatorCode : null,
      reference,
    })
    if (!typedBusinessId) nextErrors.businessId = "Anna Y-tunnus."
    setErrors(nextErrors)
    setFormError(termsAccepted ? null : "Hyväksy käyttöehdot ja tietosuojaseloste.")
    if (!typedBusinessId || Object.keys(nextErrors).length > 0 || !termsAccepted) return

    setPending(true)
    try {
      const response = await fetch("/api/license-orders", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          businessId: typedBusinessId,
          contactName,
          contactEmail,
          billingMethod,
          einvoiceAddress: billingMethod === "einvoice" ? einvoiceAddress : null,
          operatorCode: billingMethod === "einvoice" ? operatorCode : null,
          reference: reference.trim() ? reference : null,
          consent: true,
        }),
      })
      const payload = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        setFormError(orderErrorMessage(response.status, payload?.error))
        return
      }
      setSubmitted(true)
    } catch {
      setFormError("Tilauksen lähetys epäonnistui. Yritä hetken kuluttua.")
    } finally {
      setPending(false)
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-[1.5rem] border border-ok bg-ok-bg p-6 text-ok shadow-[0_24px_50px_-32px_rgba(31,61,52,0.55)] sm:p-8"
      >
        <h2 className="font-serif text-3xl text-ink">Pyyntö lähetetty!</h2>
        <p className="mt-4 text-sm leading-7 text-forest">
          Kiitos tilauksesta! Käsittelemme tilauksenne ja lähetämme laskun (149 €) valitsemallanne
          laskutustavalla seuraavana arkipäivänä. Aktivoimme rajattoman Yrityslisenssin tilillenne heti,
          kun maksu kirjautuu.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-forest px-5 font-semibold text-white hover:bg-forest-deep"
        >
          Palaa etusivulle →
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="panel grid gap-4 p-6 sm:p-8">
      <div>
        <h2 className="font-serif text-3xl tracking-tight">Tilaa yrityslaskulla</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Täytä yrityksen tiedot. Emme veloita korttia.
        </p>
      </div>
      <Field
        label="Yrityksen nimi"
        name="companyName"
        autoComplete="organization"
        value={companyName}
        error={errors.companyName}
        onChange={setCompanyName}
      />
      <Field
        label="Y-tunnus"
        name="businessId"
        autoComplete="off"
        placeholder="1234567-8"
        value={businessId}
        error={errors.businessId}
        required
        onChange={setBusinessId}
      />
      <Field
        label="Yhteyshenkilön nimi"
        name="contactName"
        autoComplete="name"
        value={contactName}
        error={errors.contactName}
        onChange={setContactName}
      />
      <Field
        label="Sähköpostiosoite"
        name="contactEmail"
        type="email"
        autoComplete="email"
        value={contactEmail}
        error={errors.contactEmail}
        hint="Käytä samaa sähköpostia, jolla kirjaudut KuittiVelhoon"
        onChange={setContactEmail}
      />
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Laskutustapa</legend>
        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line bg-white px-3 py-3 text-sm">
          <input
            type="radio"
            name="billingMethod"
            value="email"
            checked={billingMethod === "email"}
            onChange={() => setBillingMethod("email")}
            className="accent-forest"
          />
          Sähköpostilasku
        </label>
        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line bg-white px-3 py-3 text-sm">
          <input
            type="radio"
            name="billingMethod"
            value="einvoice"
            checked={billingMethod === "einvoice"}
            onChange={() => setBillingMethod("einvoice")}
            className="accent-forest"
          />
          Verkkolasku (OVT)
        </label>
        {errors.billingMethod ? <p className="text-sm text-danger">{errors.billingMethod}</p> : null}
      </fieldset>
      {billingMethod === "einvoice" ? (
        <>
          <Field
            label="Verkkolaskuosoite (OVT)"
            name="einvoiceAddress"
            autoComplete="off"
            placeholder="0037…"
            value={einvoiceAddress}
            error={errors.einvoiceAddress}
            onChange={setEinvoiceAddress}
          />
          <Field
            label="Välittäjätunnus"
            name="operatorCode"
            autoComplete="off"
            value={operatorCode}
            error={errors.operatorCode}
            onChange={setOperatorCode}
          />
        </>
      ) : null}
      <Field
        label="Laskutusviite / lisätiedot"
        name="reference"
        optional
        value={reference}
        error={errors.reference}
        onChange={setReference}
      />
      <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
        <input
          type="checkbox"
          name="consent"
          checked={termsAccepted}
          onChange={(event) => setTermsAccepted(event.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-forest"
        />
        <span>
          Tilaan yrityslisenssin ja hyväksyn{" "}
          <Link href="/kayttoehdot" className="text-forest underline-offset-4 hover:underline">
            käyttöehdot
          </Link>{" "}
          ja{" "}
          <Link href="/tietosuoja" className="text-forest underline-offset-4 hover:underline">
            tietosuojaselosteen
          </Link>
          . Lasku on 149 €. Sitä ei veloiteta 7 päivän kokeilun aikana.
        </span>
      </label>
      {formError ? (
        <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={pending}
        className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
      >
        {pending ? "Lähetetään..." : "Lähetä tilaus"}
        {pending ? null : <Check className="size-4" aria-hidden="true" />}
      </button>
    </form>
  )
}

function Field({
  label,
  name,
  value,
  error,
  hint,
  onChange,
  type = "text",
  autoComplete,
  placeholder,
  optional = false,
  required = false,
}: {
  label: string
  name: string
  value: string
  error?: string
  hint?: string
  onChange: (value: string) => void
  type?: string
  autoComplete?: string
  placeholder?: string
  optional?: boolean
  required?: boolean
}) {
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ")
  return (
    <label className="grid gap-1 text-sm font-medium" htmlFor={name}>
      <span>
        {label}
        {optional ? <span className="font-normal text-muted"> (valinnainen)</span> : null}
      </span>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        maxLength={name === "contactEmail" ? 254 : name === "reference" ? 200 : 160}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-xl border border-line bg-white px-3 font-normal"
      />
      {hint ? (
        <span id={`${name}-hint`} className="font-normal text-muted">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${name}-error`} className="font-normal text-danger">
          {error}
        </span>
      ) : null}
    </label>
  )
}
