import type { ReactNode } from "react"

const money = new Intl.NumberFormat("fi-FI", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function euro(value: number): string {
  return `${money.format(value)} €`
}

function Fade({
  className,
  at = "center",
  children,
}: {
  className: string
  at?: string
  children: ReactNode
}) {
  const mask = `radial-gradient(ellipse at ${at}, #000 32%, transparent 74%)`
  return (
    <div
      className={className}
      aria-hidden="true"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      {children}
    </div>
  )
}

export function HeroLedger() {
  const rows = Array.from({ length: 22 }, (_, index) => 28 + index * 28)
  const columns = [70, 250, 470, 760, 980]
  return (
    <Fade className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-forest opacity-[0.045]">
      <svg
        className="absolute top-1/2 left-1/2 h-[150%] w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-6"
        viewBox="0 0 1200 720"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {rows.map((y) => (
          <line key={y} x1="0" x2="1200" y1={y} y2={y} stroke="currentColor" strokeWidth="1.2" />
        ))}
        {columns.map((x) => (
          <line key={x} x1={x} x2={x} y1="0" y2="720" stroke="currentColor" strokeWidth="1.6" />
        ))}
        <line x1="118" x2="118" y1="0" y2="720" stroke="currentColor" strokeWidth="3" />
        <g transform="translate(860 70)">
          <path
            d="M18 0h150l18 16v300l-14 12-16-12-14 12-16-12-14 12-16-12-14 12-16-12-14 12-16-12V16L18 0z"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path d="M36 48h130M36 72h96M36 96h118M36 132h130M36 156h78" stroke="currentColor" strokeWidth="3" />
          <rect x="36" y="196" width="130" height="42" stroke="currentColor" strokeWidth="3" />
          <path d="M48 248h40M100 248h54M48 268h106" stroke="currentColor" strokeWidth="3" />
        </g>
        <g transform="translate(90 78)">
          <rect width="250" height="150" stroke="currentColor" strokeWidth="3" />
          <path d="M0 36h250M0 72h250M0 108h250M70 0v150M150 0v150" stroke="currentColor" strokeWidth="2" />
        </g>
      </svg>
    </Fade>
  )
}

export function BenefitsWatermark() {
  return (
    <Fade
      at="72% 48%"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-forest opacity-[0.035] blur-[1.5px]"
    >
      <svg className="absolute top-6 -right-6 h-[115%] w-[78%]" viewBox="0 0 760 460" fill="none">
        <g transform="translate(40 20)">
          <rect width="460" height="280" stroke="currentColor" strokeWidth="3" />
          <path
            d="M0 46h460M0 92h460M0 138h460M0 184h460M0 230h460M90 0v280M210 0v280M340 0v280"
            stroke="currentColor"
            strokeWidth="2"
          />
        </g>
        <g transform="translate(470 150) rotate(-16)">
          <circle cx="90" cy="90" r="78" stroke="currentColor" strokeWidth="4" />
          <circle cx="90" cy="90" r="62" stroke="currentColor" strokeWidth="2" />
          <path d="M90 28v18M90 134v18M28 90h18M134 90h18" stroke="currentColor" strokeWidth="3" />
          <text
            x="90"
            y="98"
            textAnchor="middle"
            fill="currentColor"
            fontSize="22"
            fontFamily="Georgia, serif"
            letterSpacing="3"
          >
            KUITTI
          </text>
        </g>
      </svg>
    </Fade>
  )
}

export function StepPreview({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-forest/20 bg-paper/80 p-3" aria-hidden="true">
        <div className="flex h-[4.5rem] items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-white">
          <span className="rounded-lg border border-line bg-paper px-2.5 py-1 font-mono text-[0.7rem] text-forest">
            .pdf
          </span>
          <span className="rounded-lg border border-gold/40 bg-gold/15 px-2.5 py-1 font-mono text-[0.7rem] text-forest">
            .jpg
          </span>
        </div>
      </div>
    )
  }

  if (index === 1) {
    return (
      <div className="mt-6 rounded-2xl border border-line bg-paper p-3" aria-hidden="true">
        <div className="mx-auto w-full max-w-[13rem] rounded-lg border border-line bg-white px-3 py-2.5 shadow-[0_10px_24px_-18px_rgba(17,50,39,0.8)]">
          <p className="text-center font-serif text-sm tracking-wide">Neste</p>
          <p className="mt-2 rounded-md bg-gold/20 px-1.5 py-0.5 text-[0.68rem] text-forest">Päivämäärä</p>
          <p className="mt-1 rounded-md bg-forest/10 px-1.5 py-0.5 text-[0.68rem] text-forest">ALV 25,5 %</p>
          <p className="mt-1 rounded-md bg-ok-bg px-1.5 py-0.5 text-[0.68rem] font-semibold text-ok">45,20 €</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative mt-6 h-24" aria-hidden="true">
      <div className="absolute top-9 right-0 left-8 flex items-center rounded-xl border border-forest/30 bg-white px-3 py-2 font-mono text-xs text-forest">
        kuitit.zip
      </div>
      <div className="absolute top-0 right-8 left-0 flex items-center rounded-xl bg-forest px-3 py-2 font-mono text-xs font-semibold text-paper shadow-[0_12px_24px_-16px_rgba(17,50,39,0.9)]">
        yhteenveto.xlsx
      </div>
    </div>
  )
}

const SAMPLE_ROWS = [
  ["001", "12.11.2026", "Neste", "Matka- ja ajoneuvokulut", 36.02, "25,5 %", 9.18, 45.2],
  ["002", "12.11.2026", "Verkkokauppa.com", "IT ja ohjelmistot", 102.79, "25,5 %", 26.21, 129],
  ["003", "18.11.2026", "K-Market Kamppi", "Edustus ja neuvottelu", 16.58, "14 %", 2.32, 18.9],
] as const

const SAMPLE_TOTALS = SAMPLE_ROWS.reduce(
  (sum, row) => ({
    net: sum.net + row[4],
    vat: sum.vat + row[6],
    total: sum.total + row[7],
  }),
  { net: 0, vat: 0, total: 0 },
)

export function ExcelShowcase() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4" aria-labelledby="excel-nayte">
      <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Kirjanpitäjälle</p>
      <h2 id="excel-nayte" className="mt-3 max-w-2xl font-serif text-3xl tracking-tight sm:text-4xl">
        Valmis kirjanpito-Excel
      </h2>
      <div className="relative mt-8 pt-24 sm:pt-28">
        <div
          className="pointer-events-none absolute top-0 right-3 z-0 hidden w-52 rotate-[8deg] opacity-75 sm:block"
          aria-hidden="true"
        >
          <div className="rounded-md border border-line bg-[#fffdf9] px-3.5 py-3.5 text-ink shadow-[0_18px_40px_-28px_rgba(17,50,39,0.85)]">
            <div className="mb-2 flex justify-between">
              {Array.from({ length: 8 }, (_, index) => (
                <span key={index} className="size-1.5 rounded-full bg-line" />
              ))}
            </div>
            <p className="text-center font-serif text-lg tracking-wide">NESTE</p>
            <p className="text-center text-[0.62rem] tracking-[0.22em] text-muted uppercase">Kuitti</p>
            <div className="mt-3 space-y-1.5 font-mono text-[0.65rem] text-muted">
              <div className="flex justify-between">
                <span>Diesel</span>
                <span>36,02</span>
              </div>
              <div className="flex justify-between">
                <span>ALV 25,5 %</span>
                <span>9,18</span>
              </div>
              <div className="h-px bg-line" />
              <div className="flex justify-between font-semibold text-ink">
                <span>Yhteensä</span>
                <span>45,20 €</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 overflow-hidden rounded-[1.6rem] border border-line bg-card shadow-[0_28px_60px_-36px_rgba(17,50,39,0.55)]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <p className="font-mono text-sm text-forest">yhteenveto.xlsx</p>
            <p className="text-[0.7rem] tracking-[0.16em] text-muted uppercase">Yhteenveto</p>
          </div>
          <div className="max-w-full min-w-0 overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Esimerkki KuittiVelhon yhteenveto.xlsx-taulukosta. Luvut ovat näyte.
              </caption>
              <thead>
                <tr className="bg-forest text-[0.72rem] tracking-wide text-paper uppercase">
                  {["Nro", "Pvm", "Toimittaja", "Tili", "Veroton", "ALV %", "ALV €", "Yhteensä"].map((header, index) => (
                    <th
                      key={header}
                      scope="col"
                      className={`px-3 py-2.5 font-semibold whitespace-nowrap ${index >= 4 ? "text-right" : ""}`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SAMPLE_ROWS.map((row, index) => (
                  <tr
                    key={row[0]}
                    className={`${index % 2 === 0 ? "bg-paper/70" : "bg-white"} transition-colors hover:bg-gold/15`}
                  >
                    <td className="px-3 py-2.5 font-mono text-xs">{row[0]}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{row[1]}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{row[2]}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{row[3]}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {euro(row[4])}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">{row[5]}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {euro(row[6])}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      {euro(row[7])}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#e7efea] font-bold">
                  <th scope="row" colSpan={4} className="px-3 py-3 text-left tracking-[0.14em] uppercase">
                    YHTEENSÄ
                  </th>
                  <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">{euro(SAMPLE_TOTALS.net)}</td>
                  <td className="px-3 py-3" />
                  <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">{euro(SAMPLE_TOTALS.vat)}</td>
                  <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">{euro(SAMPLE_TOTALS.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}

export function CtaLineArt() {
  return (
    <svg
      className="pointer-events-none absolute top-0 right-0 h-full w-[min(34rem,58%)] text-paper opacity-10"
      viewBox="0 0 520 360"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <g transform="translate(70 28) rotate(-16 180 150)">
        <rect x="20" y="10" width="300" height="190" stroke="currentColor" strokeWidth="2" />
        <path
          d="M20 48h300M20 86h300M20 124h300M20 162h300M90 10v190M170 10v190M250 10v190"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M250 230h150l16 14v150l-12 10-14-10-14 10-14-10-14 10-14-10-14 10-12-10V244l16-14z"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M270 270h110M270 294h78M270 318h110M270 350h70" stroke="currentColor" strokeWidth="2" />
      </g>
    </svg>
  )
}
