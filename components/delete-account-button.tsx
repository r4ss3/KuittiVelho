"use client"

import { useEffect, useId, useRef, useState } from "react"

export function DeleteAccountButton() {
  const [open, setOpen] = useState(false)
  const [phrase, setPhrase] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const node = dialogRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = () =>
      [...(node?.querySelectorAll<HTMLElement>("button, input, [href]") ?? [])].filter(
        (item) => !item.hasAttribute("disabled"),
      )
    focusable()[0]?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== "Tab" || !node) return
      const items = focusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      previous?.focus()
    }
  }, [open])

  async function removeAccount() {
    if (pending || phrase !== "POISTA") return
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
      setPending(false)
    }
  }

  return (
    <section id="tili" className="mt-16 rounded-3xl border border-line bg-card p-6 sm:p-8">
      <h2 className="font-serif text-2xl tracking-tight">Tili ja tiedot</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Voit poistaa tilin ja siihen liittyvät henkilötiedot. Kuittitiedostoja ei ole tallennettu.
        Kirjanpitolain edellyttämästä laskusta voidaan säilyttää anonymisoitu rivi ilman nimeäsi ja
        sähköpostiasi.
      </p>
      <button
        type="button"
        onClick={() => {
          setPhrase("")
          setError(null)
          setOpen(true)
        }}
        className="mt-5 h-11 rounded-full border border-danger px-4 text-sm font-semibold text-danger hover:bg-danger-bg"
      >
        Poista tilini ja kaikki tietoni
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-lg rounded-3xl bg-card p-6 shadow-[0_24px_50px_-28px_rgba(8,20,16,0.7)]"
          >
            <h3 id={titleId} className="font-serif text-2xl tracking-tight">
              Poistetaanko tili pysyvästi?
            </h3>
            <p className="mt-3 text-sm leading-6 text-muted">
              Käyttäjätili, profiili ja käyttökiintiö poistetaan. Aktiivinen Stripe-tilaus peruutetaan.
              Toimintoa ei voi perua. Kirjoita POISTA vahvistaaksesi.
            </p>
            <label className="mt-4 grid gap-1 text-sm font-medium">
              Vahvistus
              <input
                value={phrase}
                onChange={(event) => setPhrase(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="h-11 rounded-xl border border-line bg-white px-3 font-normal tracking-widest"
              />
            </label>
            {error ? (
              <p role="alert" className="mt-3 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-11 rounded-full border border-line px-4 text-sm font-semibold hover:bg-paper"
              >
                Peruuta
              </button>
              <button
                type="button"
                onClick={() => void removeAccount()}
                disabled={pending || phrase !== "POISTA"}
                className="h-11 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? "Poistetaan…" : "Poista tili pysyvästi"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
