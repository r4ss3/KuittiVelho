"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Check, FileArchive, LoaderCircle, TriangleExclamationPoint, Upload } from "lucide-react"
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/lib/accounting"
import { basenameOnly, buildExportNames } from "@/lib/filenames"
import { asMoney } from "@/lib/receipts"
import { resolveReceiptType, extensionForMime, type ReceiptExtension, type ReceiptMime } from "@/lib/files"
import { MAX_RECEIPT_BYTES, RECEIPT_ACCEPT } from "@/lib/constants"
import {
  isRetryableReceiptFailure,
  RECEIPT_AUTO_RETRIES,
  RECEIPT_CONCURRENCY,
  shrinkPhoto,
} from "@/lib/receipt-batch"
import { describeAccess } from "@/lib/plans"

type ItemStatus = "queued" | "processing" | "done" | "error" | "limit"

type ReceiptItem = {
  id: string
  file: File
  mime: ReceiptMime
  status: ItemStatus
  error: string | null
  date: string | null
  vendor: string | null
  amount: number | null
  vatAmount: number | null
  selite: string | null
  kululaji: string | null
  netAmount: number | null
  vatRate: string | null
  paymentMethod: string | null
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
  selite?: string | null
  kululaji?: string | null
  netAmount?: number | null
  vatRate?: string | null
  paymentMethod?: string | null
  missingFields?: string[]
  suggestedFilename?: string
  extension?: ReceiptExtension
  receiptsUsed?: number
  isPro?: boolean
  plan?: string
}

const ERROR_TEXT: Record<string, string> = {
  LIMIT_REACHED: "Tämän jakson kuittikiintiö on täynnä.",
  TRIAL_EXPIRED: "7 päivän kokeilu on päättynyt.",
  FILE_TOO_LARGE: "Tiedosto on yli 10 Mt.",
  UNSUPPORTED_TYPE: "Sallitut tyypit ovat PDF, JPG ja PNG.",
  UNAUTHENTICATED: "Istunto vanheni. Kirjaudu uudelleen.",
  PROFILE_MISSING: "Käyttäjäprofiilia ei löydy.",
  UPSTREAM: "Kuitin lukeminen epäonnistui.",
  CONFIG: "Palvelun asetukset ovat kesken.",
  BAD_REQUEST: "Tiedosto ei kelpaa.",
  RATE_LIMITED: "Liian monta pyyntöä. Odota hetki.",
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function readProcessPayload(response: Response): Promise<ProcessResponse> {
  try {
    return (await response.json()) as ProcessResponse
  } catch {
    return {}
  }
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
  plan,
  createdAt,
  checkout,
}: {
  receiptsUsed: number
  isPro: boolean
  plan: string
  createdAt: string
  checkout: "success" | "cancel" | null
}) {
  const [items, setItems] = useState<ReceiptItem[]>([])
  const [used, setUsed] = useState(receiptsUsed)
  const [pro, setPro] = useState(isPro)
  const [currentPlan, setCurrentPlan] = useState(plan)
  const [numbered, setNumbered] = useState(true)
  const [notices, setNotices] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const access = describeAccess({
    plan: currentPlan,
    isPro: pro,
    receiptsUsed: used,
    createdAt,
  })
  const limitReached = !access.allowed
  const itemsRef = useRef(items)
  const runningRef = useRef(false)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const doneItems = items.filter((item) => item.status === "done")
  const failedItems = items.filter((item) => item.status === "error")
  const exportNames = buildExportNames(
    doneItems.map((item) => ({ basename: item.filename, extension: item.extension })),
    numbered,
  )
  const nameById = new Map(doneItems.map((item, index) => [item.id, exportNames[index]]))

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
        mime,
        status: "queued",
        error: null,
        date: null,
        vendor: null,
        amount: null,
        vatAmount: null,
        selite: null,
        kululaji: null,
        netAmount: null,
        vatRate: null,
        paymentMethod: null,
        missingFields: [],
        filename: basenameOnly(file.name).replace(/\.(pdf|png|jpe?g)$/i, ""),
        extension: extensionForMime(mime),
      })
    }

    setNotices(rejected)
    if (accepted.length > 0) {
      setItems((current) => {
        const next = [...current, ...accepted]
        itemsRef.current = next
        return next
      })
    }
  }

  function patch(id: string, partial: Partial<ReceiptItem>) {
    setItems((current) => {
      const next = current.map((item) => (item.id === id ? { ...item, ...partial } : item))
      itemsRef.current = next
      return next
    })
  }

  async function uploadFile(item: ReceiptItem): Promise<File> {
    if (item.mime !== "image/jpeg" && item.mime !== "image/png") return item.file
    const prepared = await shrinkPhoto(item.file, item.mime)
    if (prepared !== item.file) patch(item.id, { file: prepared })
    return prepared
  }

  async function processOne(item: ReceiptItem): Promise<boolean> {
    patch(item.id, { status: "processing", error: null })
    const file = await uploadFile(item)
    let networkError = false

    for (let attempt = 0; attempt <= RECEIPT_AUTO_RETRIES; attempt += 1) {
      if (attempt > 0) await wait(700 * attempt)
      networkError = false
      try {
        const body = new FormData()
        body.set("file", file)
        const response = await fetch("/api/process-receipt", {
          method: "POST",
          body,
          credentials: "same-origin",
        })
        const payload = await readProcessPayload(response)
        if (typeof payload.receiptsUsed === "number") setUsed(payload.receiptsUsed)
        if (typeof payload.isPro === "boolean") setPro(payload.isPro)
        if (typeof payload.plan === "string") setCurrentPlan(payload.plan)

        if (response.ok && !payload.error) {
          patch(item.id, {
            status: "done",
            error: null,
            file,
            date: payload.date ?? null,
            vendor: payload.vendor ?? null,
            amount: typeof payload.amount === "number" ? payload.amount : null,
            vatAmount: typeof payload.vatAmount === "number" ? payload.vatAmount : null,
            selite: typeof payload.selite === "string" ? payload.selite : null,
            kululaji: typeof payload.kululaji === "string" ? payload.kululaji : null,
            netAmount: typeof payload.netAmount === "number" ? payload.netAmount : null,
            vatRate: typeof payload.vatRate === "string" ? payload.vatRate : null,
            paymentMethod: typeof payload.paymentMethod === "string" ? payload.paymentMethod : "Ei mainittu",
            missingFields: Array.isArray(payload.missingFields) ? payload.missingFields : [],
            filename: payload.suggestedFilename || item.filename,
            extension: payload.extension ?? item.extension,
          })
          return false
        }

        const code = payload.error ?? "UPSTREAM"
        const stop =
          code === "LIMIT_REACHED" ||
          code === "TRIAL_EXPIRED" ||
          code === "UNAUTHENTICATED" ||
          code === "PROFILE_MISSING"
        if (!stop && attempt < RECEIPT_AUTO_RETRIES && isRetryableReceiptFailure(response.status, false)) {
          continue
        }
        patch(item.id, {
          status: stop && code !== "UNAUTHENTICATED" && code !== "PROFILE_MISSING" ? "limit" : "error",
          error: ERROR_TEXT[code] ?? "Kuitin käsittely epäonnistui.",
          file,
        })
        return stop
      } catch {
        networkError = true
        if (attempt < RECEIPT_AUTO_RETRIES && isRetryableReceiptFailure(null, true)) continue
      }
    }

    patch(item.id, {
      status: "error",
      error: networkError ? "Yhteys palvelimeen katkesi." : "Kuitin käsittely epäonnistui.",
      file,
    })
    return false
  }

  async function runWorkerQueue(queue: ReceiptItem[]) {
    if (runningRef.current || limitReached || queue.length === 0) return
    runningRef.current = true
    setBusy(true)
    let finished = 0
    setProgress({ done: 0, total: queue.length })
    let cursor = 0
    let stop = false

    async function worker() {
      while (!stop) {
        const index = cursor
        cursor += 1
        const item = queue[index]
        if (!item) return
        const halt = await processOne(item)
        finished += 1
        setProgress({ done: finished, total: queue.length })
        if (halt) stop = true
      }
    }

    try {
      const workers = Array.from({ length: Math.min(RECEIPT_CONCURRENCY, queue.length) }, () => worker())
      await Promise.all(workers)
    } finally {
      runningRef.current = false
      setBusy(false)
      setProgress(null)
    }
  }

  function analyze() {
    void runWorkerQueue(itemsRef.current.filter((item) => item.status === "queued"))
  }

  function retryFailed() {
    void runWorkerQueue(itemsRef.current.filter((item) => item.status === "error"))
  }

  async function downloadZip() {
    const current = itemsRef.current.filter((item) => item.status === "done")
    if (current.length === 0) return
    const names = buildExportNames(
      current.map((item) => ({ basename: item.filename, extension: item.extension })),
      numbered,
    )
    const [{ default: JSZip }, { buildSummaryWorkbook }] = await Promise.all([
      import("jszip"),
      import("@/lib/summary-workbook"),
    ])
    const zip = new JSZip()
    const folder = zip.folder("kuitit")
    if (!folder) return

    current.forEach((item, index) => {
      folder.file(names[index] ?? `kuitti-${index + 1}.${item.extension}`, item.file)
    })

    zip.file(
      "yhteenveto.xlsx",
      await buildSummaryWorkbook(
        current.map((item, index) => ({
          voucher: String(index + 1).padStart(3, "0"),
          date: item.date,
          vendor: item.vendor,
          selite: item.selite,
          kululaji: item.kululaji,
          netAmount: item.netAmount,
          vatRate: item.vatRate,
          amount: item.amount,
          vatAmount: item.vatAmount,
          paymentMethod: item.paymentMethod,
          filename: names[index] ?? item.filename,
          missingFields: item.missingFields,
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

  return (
    <section className="mt-8 grid gap-5">
      {checkout === "success" ? (
        <p role="status" className="rounded-2xl bg-ok-bg px-4 py-3 text-sm text-ok">
          Maksu vastaanotettu. Paketti päivittyy, kun Stripe vahvistaa tilauksen.
        </p>
      ) : null}
      {checkout === "cancel" ? (
        <p role="status" className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">
          Maksu peruutettiin. Nykyinen käyttöoikeus säilyy ennallaan.
        </p>
      ) : null}

      <div className="panel overflow-hidden">
        <div className="perforation" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-5 sm:px-6">
          <div>
            <p className="text-sm text-muted">Käyttöraja</p>
            <p className="mt-1 font-mono text-2xl tabular-nums">{access.label}</p>
            {access.blockedMessage ? (
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{access.blockedMessage}</p>
            ) : null}
          </div>
          {access.plan !== "pro" ? (
            <Link
              href="/hinnoittelu"
              className="inline-flex min-h-11 items-center rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white hover:bg-forest-deep"
            >
              {access.allowed ? "Katso paketit" : "Valitse paketti"}
            </Link>
          ) : null}
        </div>
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm leading-6">
        <input
          id="running-numbers"
          type="checkbox"
          checked={numbered}
          onChange={(event) => setNumbered(event.target.checked)}
          className="size-5 shrink-0 accent-forest"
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
        <label htmlFor="receipt-files" className="mt-3 flex min-h-11 cursor-pointer flex-col items-center justify-center font-medium">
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
          Tiedosto lähetetään vain väliaikaisesti tutkittavaksi, jonka jälkeen se poistuu.
          KuittiVelho ei tallenna kuitteja tietokantaan.
        </p>
      </div>

      {notices.length > 0 ? (
        <ul role="alert" className="grid gap-1 text-sm text-danger">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      ) : null}

      {progress ? (
        <p role="status" className="text-sm font-medium text-forest">
          Käsitelty {progress.done} / {progress.total} kuittia...
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul className="grid gap-3">
          {items.map((item) => {
            const exportName = nameById.get(item.id)
            return (
              <li key={item.id} className="panel px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm break-all text-muted">{basenameOnly(item.file.name)}</p>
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
                    className="inline-flex min-h-11 items-center px-2 text-sm text-muted underline-offset-4 hover:underline"
                    onClick={() =>
                      setItems((current) => {
                        const next = current.filter((entry) => entry.id !== item.id)
                        itemsRef.current = next
                        return next
                      })
                    }
                  >
                    Poista
                  </button>
                </div>

                {item.status === "done" ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <Info label="Päivämäärä" value={dateLabel(item.date)} />
                    <Info label="Myyjä" value={item.vendor ?? "—"} />
                    <Info label="Yhteensä" value={money(item.amount)} />
                    <Info label="ALV" value={money(item.vatAmount)} />
                    <label className="grid gap-1 text-sm sm:col-span-2">
                      Selite
                      <input
                        value={item.selite ?? ""}
                        maxLength={180}
                        autoComplete="off"
                        onChange={(event) => patch(item.id, { selite: event.target.value || null })}
                        className="h-11 rounded-xl border border-line bg-white px-3 md:h-10"
                      />
                    </label>
                    <label className="grid gap-1 text-sm sm:col-span-2">
                      Kululaji
                      <select
                        value={item.kululaji ?? ""}
                        onChange={(event) => patch(item.id, { kululaji: event.target.value || null })}
                        className="h-11 rounded-xl border border-line bg-white px-3 md:h-10"
                      >
                        <option value="">Valitse kululaji</option>
                        {EXPENSE_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                      Veroton summa
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        value={item.netAmount ?? ""}
                        onChange={(event) => patch(item.id, { netAmount: asMoney(event.target.value) })}
                        className="h-11 rounded-xl border border-line bg-white px-3 md:h-10"
                      />
                    </label>
                    <Info label="ALV-kanta" value={item.vatRate ?? "—"} />
                    <label className="grid gap-1 text-sm">
                      Maksutapa
                      <select
                        value={item.paymentMethod ?? "Ei mainittu"}
                        onChange={(event) => patch(item.id, { paymentMethod: event.target.value })}
                        className="h-11 rounded-xl border border-line bg-white px-3 md:h-10"
                      >
                        {PAYMENT_METHODS.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm sm:col-span-4">
                      Tiedostonimi
                      <input
                        value={item.filename}
                        maxLength={120}
                        spellCheck={false}
                        autoComplete="off"
                        onChange={(event) => patch(item.id, { filename: event.target.value })}
                        className="h-11 rounded-xl border border-line bg-white px-3 md:h-10"
                      />
                      <span className="break-all text-muted">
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
          disabled={busy || limitReached || !items.some((item) => item.status === "queued")}
          className="h-12 rounded-xl bg-forest px-5 font-semibold text-white hover:bg-forest-deep disabled:opacity-50"
        >
          {busy ? "Analysoidaan…" : "Analysoi kuitit"}
        </button>
        {failedItems.length > 0 ? (
          <button
            type="button"
            onClick={retryFailed}
            disabled={busy || limitReached}
            className="h-12 rounded-xl border border-forest px-5 font-semibold text-forest hover:bg-white disabled:opacity-50"
          >
            Yritä epäonnistuneita uudelleen
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void downloadZip()}
          disabled={busy || doneItems.length === 0}
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-forest px-5 font-semibold text-forest hover:bg-white disabled:opacity-50"
        >
          <FileArchive className="size-4" aria-hidden="true" />
          Lataa ZIP ja yhteenveto.xlsx
        </button>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-muted">
        Vinkki: Tallenna valmis Excel-taulukko tilikauden päätteeksi PDF-muotoon muuttumattomuuden
        varmistamiseksi (Kirjanpitolaki).
      </p>
      <p className="sr-only" aria-live="polite">
        {progress ? "" : `${doneItems.length} kuittia valmiina.`}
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
