"use client"

import { useEffect, useRef, useState } from "react"
import { Check, FileArchive, LoaderCircle, TriangleExclamationPoint, Upload } from "lucide-react"
import { buildSummaryCsv } from "@/lib/csv"
import { basenameOnly, buildExportNames } from "@/lib/filenames"
import { resolveReceiptType, extensionForMime, type ReceiptExtension } from "@/lib/files"
import { FREE_RECEIPT_LIMIT, MAX_RECEIPT_BYTES, PRO_PRICE_LABEL, RECEIPT_ACCEPT } from "@/lib/constants"
import { usageLabel } from "@/lib/usage"

type ItemStatus = "queued" | "processing" | "done" | "error" | "limit"

type ReceiptItem = {
  id: string
  file: File
  status: ItemStatus
  error: string | null
  date: string | null
  vendor: string | null
  amount: number | null
  vatAmount: number | null
  missingFields: string[]
  filename: string
  extension: ReceiptExtension
}

type ProcessResponse = {
  error?: string
  date?: string | null
  vendor?: string | null
  amount?: number | null
  vatAmount?: number | null
  missingFields?: string[]
  suggestedFilename?: string
  extension?: ReceiptExtension
  receiptsUsed?: number
  isPro?: boolean
}

const ERROR_TEXT: Record<string, string> = {
  LIMIT_REACHED: "Ilmaiset kuitit on käytetty.",
  FILE_TOO_LARGE: "Tiedosto on yli 10 Mt.",
  UNSUPPORTED_TYPE: "Sallitut tyypit ovat PDF, JPG ja PNG.",
  UNAUTHENTICATED: "Istunto vanheni. Kirjaudu uudelleen.",
  PROFILE_MISSING: "Käyttäjäprofiilia ei löydy.",
  UPSTREAM: "Kuitin lukeminen epäonnistui.",
  CONFIG: "Palvelun asetukset ovat kesken.",
  BAD_REQUEST: "Tiedosto ei kelpaa.",
  RATE_LIMITED: "Liian monta pyyntöä. Odota hetki.",
}

function money(value: number | null): string {
  if (value === null) return "—"
  return new Intl.NumberFormat("fi-FI", { style: "currency", currency: "EUR" }).format(value)
}

function dateLabel(value: string | null): string {
  if (!value) return "—"
  const [year, month, day] = value.split("-")
  if (!year || !month || !day) return value
  return `${Number(day)}.${Number(month)}.${year}`
}

export function ReceiptWorkspace({
  receiptsUsed,
  isPro,
  checkout,
}: {
  receiptsUsed: number
  isPro: boolean
  checkout: "success" | "cancel" | null
}) {
  const [items, setItems] = useState<ReceiptItem[]>([])
  const [used, setUsed] = useState(receiptsUsed)
  const [pro, setPro] = useState(isPro)
  const [numbered, setNumbered] = useState(false)
  const [notices, setNotices] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const doneItems = items.filter((item) => item.status === "done")
  const exportNames = buildExportNames(
    doneItems.map((item) => ({ basename: item.filename, extension: item.extension })),
    numbered,
  )
  const nameById = new Map(doneItems.map((item, index) => [item.id, exportNames[index]]))
  const limitReached = !pro && used >= FREE_RECEIPT_LIMIT

  async function addFiles(list: FileList | File[]) {
    const incoming = Array.from(list)
    const rejected: string[] = []
    const accepted: ReceiptItem[] = []
    const currentCount = itemsRef.current.length

    for (const file of incoming) {
      if (currentCount + accepted.length >= 25) {
        rejected.push("Voit lisätä enintään 25 kuittia kerralla.")
        break
      }
      if (file.size > MAX_RECEIPT_BYTES || file.size < 32) {
        rejected.push(`${basenameOnly(file.name)} ei ole kelvollinen kuitti (enintään 10 Mt).`)
        continue
      }
      const head = new Uint8Array(await file.slice(0, 16).arrayBuffer())
      const mime = resolveReceiptType(head, file.type)
      if (!mime) {
        rejected.push(`${basenameOnly(file.name)} ei ole PDF, JPG tai PNG.`)
        continue
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        status: "queued",
        error: null,
        date: null,
        vendor: null,
        amount: null,
        vatAmount: null,
        missingFields: [],
        filename: basenameOnly(file.name).replace(/\.(pdf|png|jpe?g)$/i, ""),
        extension: extensionForMime(mime),
      })
    }

    setNotices(rejected)
    if (accepted.length > 0) setItems((current) => [...current, ...accepted])
  }

  function patch(id: string, partial: Partial<ReceiptItem>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...partial } : item)))
  }

  async function analyze() {
    if (busy || limitReached) return
    setBusy(true)
    setPayError(null)
    const queue = itemsRef.current.filter((item) => item.status === "queued" || item.status === "error")

    for (const item of queue) {
      patch(item.id, { status: "processing", error: null })
      const body = new FormData()
      body.set("file", item.file)
      try {
        const response = await fetch("/api/process-receipt", {
          method: "POST",
          body,
          credentials: "same-origin",
        })
        const payload = (await response.json()) as ProcessResponse
        if (typeof payload.receiptsUsed === "number") setUsed(payload.receiptsUsed)
        if (payload.isPro === true) setPro(true)

        if (!response.ok || payload.error) {
          const code = payload.error ?? "UPSTREAM"
          patch(item.id, {
            status: code === "LIMIT_REACHED" ? "limit" : "error",
            error: ERROR_TEXT[code] ?? "Kuitin käsittely epäonnistui.",
          })
          if (code === "LIMIT_REACHED" || code === "UNAUTHENTICATED" || code === "PROFILE_MISSING") break
          continue
        }

        patch(item.id, {
          status: "done",
          error: null,
          date: payload.date ?? null,
          vendor: payload.vendor ?? null,
          amount: typeof payload.amount === "number" ? payload.amount : null,
          vatAmount: typeof payload.vatAmount === "number" ? payload.vatAmount : null,
          missingFields: Array.isArray(payload.missingFields) ? payload.missingFields : [],
          filename: payload.suggestedFilename || item.filename,
          extension: payload.extension ?? item.extension,
        })
      } catch {
        patch(item.id, { status: "error", error: "Yhteys palvelimeen katkesi." })
      }
    }

    setBusy(false)
  }

  async function downloadZip() {
    const current = itemsRef.current.filter((item) => item.status === "done")
    if (current.length === 0) return
    const names = buildExportNames(
      current.map((item) => ({ basename: item.filename, extension: item.extension })),
      numbered,
    )
    const { default: JSZip } = await import("jszip")
    const zip = new JSZip()
    const folder = zip.folder("kuitit")
    if (!folder) return

    current.forEach((item, index) => {
      folder.file(names[index] ?? `kuitti-${index + 1}.${item.extension}`, item.file)
    })

    zip.file(
      "yhteenveto.csv",
      buildSummaryCsv(
        current.map((item, index) => ({
          voucher: numbered ? String(index + 1).padStart(3, "0") : "",
          date: item.date,
          vendor: item.vendor,
          amount: item.amount,
          vatAmount: item.vatAmount,
          filename: names[index] ?? item.filename,
          missingFields: item.missingFields,
          originalName: basenameOnly(item.file.name),
        })),
      ),
    )

    const blob = await zip.generateAsync({ type: "blob" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `kuittivelho-kirjanpito-${new Date().toISOString().slice(0, 10)}.zip`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function startCheckout() {
    setPaying(true)
    setPayError(null)
    try {
      const response = await fetch("/api/checkout", { method: "POST", credentials: "same-origin" })
      const payload = (await response.json()) as { url?: string; error?: string }
      if (payload.error === "ALREADY_PRO") {
        setPro(true)
        setPayError("Pro-jäsenyys on jo käytössä.")
        return
      }
      if (!payload.url) {
        setPayError("Maksun aloitus epäonnistui. Yritä hetken kuluttua.")
        return
      }
      const target = new URL(payload.url)
      if (target.hostname !== "checkout.stripe.com" || target.protocol !== "https:") {
        setPayError("Maksun osoite ei kelpaa.")
        return
      }
      window.location.assign(target.toString())
    } catch {
      setPayError("Maksun aloitus epäonnistui.")
    } finally {
      setPaying(false)
    }
  }

  return (
    <section className="mt-8 grid gap-5">
      {checkout === "success" ? (
        <p role="status" className="rounded-2xl bg-ok-bg px-4 py-3 text-sm text-ok">
          Maksu vastaanotettu. Pro-jäsenyys päivittyy, kun Stripe vahvistaa tilauksen.
        </p>
      ) : null}
      {checkout === "cancel" ? (
        <p role="status" className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">
          Maksu peruutettiin. Ilmainen kiintiö säilyy ennallaan.
        </p>
      ) : null}

      <div className="panel overflow-hidden">
        <div className="perforation" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-5 sm:px-6">
          <div>
            <p className="text-sm text-muted">Käyttöraja</p>
            <p className="mt-1 font-serif text-2xl tabular-nums">{usageLabel(used, pro)}</p>
          </div>
          {!pro ? (
            <button
              type="button"
              onClick={startCheckout}
              disabled={paying}
              className="rounded-xl bg-forest px-4 py-3 text-left text-sm font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
            >
              {paying ? "Avataan kassaa…" : `Hanki rajaton käyttö hintaan ${PRO_PRICE_LABEL}`}
            </button>
          ) : null}
        </div>
        {payError ? (
          <p role="alert" className="px-5 pb-4 text-sm text-danger sm:px-6">
            {payError}
          </p>
        ) : null}
      </div>

      <label className="flex items-start gap-3 text-sm leading-6">
        <input
          id="running-numbers"
          type="checkbox"
          checked={numbered}
          onChange={(event) => setNumbered(event.target.checked)}
          className="mt-1 size-4 accent-forest"
        />
        <span>Lisää juokseva tositenumerointi tiedostojen alkuun (esim. 001_)</span>
      </label>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void addFiles(event.dataTransfer.files)
        }}
        className={`rounded-3xl border-2 border-dashed px-6 py-10 text-center ${
          dragging ? "border-forest bg-ok-bg" : "border-line bg-card"
        }`}
      >
        <Upload className="mx-auto size-7 text-forest" aria-hidden="true" />
        <label htmlFor="receipt-files" className="mt-3 block cursor-pointer font-medium">
          Pudota PDF-, JPG- tai PNG-kuitit tähän
          <span className="mt-1 block text-sm font-normal text-muted">
            tai valitse tiedostot. Enintään 10 Mt / tiedosto.
          </span>
        </label>
        <input
          id="receipt-files"
          type="file"
          multiple
          accept={RECEIPT_ACCEPT}
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void addFiles(event.target.files)
            event.target.value = ""
          }}
        />
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted">
          Tiedosto lähetetään analysoitavaksi Google Gemini -palveluun. KuittiVelho ei tallenna
          kuittia tietokantaan.
        </p>
      </div>

      {notices.length > 0 ? (
        <ul role="alert" className="grid gap-1 text-sm text-danger">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      ) : null}

      {items.length > 0 ? (
        <ul className="grid gap-3">
          {items.map((item) => {
            const exportName = nameById.get(item.id)
            return (
              <li key={item.id} className="panel px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted">{basenameOnly(item.file.name)}</p>
                    <p className="mt-1 text-sm">
                      {item.status === "processing"
                        ? "Luetaan kuittia…"
                        : item.status === "queued"
                          ? "Jonossa"
                          : item.status === "done"
                            ? item.missingFields.length === 0
                              ? "Kirjanpitokelpoinen"
                              : "Tarkista puuttuvat tiedot"
                            : "Käsittely keskeytyi"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-sm text-muted underline-offset-4 hover:underline"
                    onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}
                  >
                    Poista
                  </button>
                </div>

                {item.status === "done" ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <Info label="Päivämäärä" value={dateLabel(item.date)} />
                    <Info label="Myyjä" value={item.vendor ?? "—"} />
                    <Info label="Summa" value={money(item.amount)} />
                    <Info label="ALV" value={money(item.vatAmount)} />
                    <label className="grid gap-1 text-sm sm:col-span-4">
                      Tiedostonimi
                      <input
                        value={item.filename}
                        maxLength={120}
                        spellCheck={false}
                        autoComplete="off"
                        onChange={(event) => patch(item.id, { filename: event.target.value })}
                        className="h-10 rounded-xl border border-line bg-white px-3"
                      />
                      <span className="text-muted">
                        Pakettiin: {exportName ?? `${item.filename}.${item.extension}`}
                      </span>
                    </label>
                    {item.missingFields.length > 0 ? (
                      <p className="flex gap-2 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger sm:col-span-4">
                        <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        Puuttuu: {item.missingFields.join(", ")}
                      </p>
                    ) : (
                      <p className="flex gap-2 rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok sm:col-span-4">
                        <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        Päivämäärä, myyjä, summa ja ALV löytyivät.
                      </p>
                    )}
                  </div>
                ) : null}

                {item.error ? (
                  <p role="alert" className="mt-3 text-sm text-danger">
                    {item.error}
                  </p>
                ) : null}
                {item.status === "processing" ? (
                  <LoaderCircle className="mt-3 size-4 animate-spin text-forest" aria-hidden="true" />
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void analyze()}
          disabled={busy || limitReached || !items.some((item) => item.status === "queued" || item.status === "error")}
          className="h-12 rounded-xl bg-forest px-5 font-semibold text-white hover:bg-forest-deep disabled:opacity-50"
        >
          {busy ? "Analysoidaan…" : "Analysoi kuitit"}
        </button>
        <button
          type="button"
          onClick={() => void downloadZip()}
          disabled={busy || doneItems.length === 0}
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-forest px-5 font-semibold text-forest hover:bg-white disabled:opacity-50"
        >
          <FileArchive className="size-4" aria-hidden="true" />
          Lataa ZIP-paketti kirjanpitoon
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {busy ? "Kuitteja käsitellään." : `${doneItems.length} kuittia valmiina.`}
      </p>
    </section>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-sm font-medium break-words">{value}</p>
    </div>
  )
}
