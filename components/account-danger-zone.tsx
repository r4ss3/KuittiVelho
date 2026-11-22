"use client"

import { useEffect, useId, useRef, useState } from "react"

export function AccountDangerZone() {
  const [open, setOpen] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [phrase, setPhrase] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const openButtonRef = useRef<HTMLButtonElement>(null)
  const pendingRef = useRef(false)
  const checkboxId = useId()
  const ready = accepted && phrase === "POISTA" && !pending

  useEffect(() => {
    if (!open) return
    const node = panelRef.current
    const checkbox = node?.querySelector<HTMLInputElement>("input[type='checkbox']")
    checkbox?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.preventDefault()
      setOpen(false)
      setAccepted(false)
      setPhrase("")
      setError(null)
      openButtonRef.current?.focus()
    }

    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  function collapse() {
    setOpen(false)
    setAccepted(false)
    setPhrase("")
    setError(null)
    openButtonRef.current?.focus()
  }

  async function removeAccount() {
    if (pendingRef.current || !accepted || phrase !== "POISTA") return
    pendingRef.current = true
    setPending(true)
    setError(null)
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "POISTA" }),
      })
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Liian monta yritystä. Odota hetki ja yritä uudelleen."
            : "Tilin poisto ei onnistunut. Yritä hetken kuluttua tai kirjoita osoitteeseen kuittivelho@gmail.com.",
        )
        return
      }
      window.location.assign("/")
    } catch {
      setError("Tilin poisto ei onnistunut. Yritä hetken kuluttua.")
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <section className="rounded-3xl border border-danger bg-card p-6 sm:p-8">
      <h2 className="font-serif text-2xl tracking-tight text-danger">Vaaravyöhyke: Tilin ja tietojen poisto</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Tilin poisto poistaa käyttäjätilin, profiilin ja käyttökiintiön. Kuittitiedostoja ei ole tallennettu.
        Aktiivinen Stripe-tilaus peruutetaan. Kirjanpitolain edellyttämästä laskusta voidaan säilyttää anonymisoitu
        rivi ilman nimeäsi ja sähköpostiasi. Toimintoa ei voi perua.
      </p>
      <button
        ref={openButtonRef}
        type="button"
        aria-expanded={open}
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
        className="mt-5 h-11 rounded-full border border-danger px-4 text-sm font-semibold text-danger hover:bg-danger-bg"
      >
        Poista tili ja kaikki tiedot
      </button>

      {open ? (
        <div ref={panelRef} className="mt-5 rounded-2xl border border-danger bg-danger-bg p-4 sm:p-5">
          <p className="text-sm leading-6 text-ink">
            Vahvista poisto rastilla ja kirjoittamalla POISTA. Molemmat vaaditaan, ennen kuin poisto voidaan tehdä.
          </p>
          <label htmlFor={checkboxId} className="mt-4 flex min-h-11 items-center gap-3 text-sm leading-6">
            <input
              id={checkboxId}
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="size-5 shrink-0 accent-danger"
            />
            <span>Ymmärrän, että tilini ja mahdollinen käyttöoikeuteni poistetaan pysyvästi</span>
          </label>
          <label className="mt-4 grid gap-1 text-sm font-medium" htmlFor="delete-phrase">
            Kirjoita POISTA
            <input
              id="delete-phrase"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="h-11 rounded-xl border border-line bg-white px-3 font-normal tracking-widest"
            />
          </label>
          {error ? (
            <p role="alert" className="mt-3 rounded-xl bg-white px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={collapse}
              className="h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-paper"
            >
              Peruuta
            </button>
            <button
              type="button"
              onClick={() => void removeAccount()}
              disabled={!ready}
              className="h-11 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {pending ? "Poistetaan…" : "Vahvista ja poista tili pysyvästi"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
