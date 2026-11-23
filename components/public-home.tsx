import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { FaqAccordion } from "@/components/faq-accordion"
import { BenefitsWatermark, ExcelShowcase, HeroLedger, StepPreview } from "@/components/home-visuals"
import { MobileSnapRow } from "@/components/mobile-snap-row"
import { PricingSection } from "@/components/pricing-section"

const buttonPrimary =
  "inline-flex h-11 items-center justify-center rounded-lg bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-deep"
const buttonSecondary =
  "inline-flex h-11 items-center justify-center rounded-lg border border-[#E2DDD5] bg-white px-4 text-sm font-semibold text-forest hover:border-forest"

function WrappedName({ name }: { name: string }) {
  const parts = name.split("_")
  return (
    <>
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {index > 0 ? "_" : null}
          {part}
          {index < parts.length - 1 ? <wbr /> : null}
        </span>
      ))}
    </>
  )
}

const BEFORE = ["IMG_4829.jpg", "lasku(1).pdf", "kuitti_scan.png"]

const AFTER = [
  { name: "001_2026-11-12_Neste_45,20e.pdf", note: "ALV 25,5 % OK" },
  { name: "002_2026-11-12_Verkkokauppa_129,00e.pdf", note: "ALV 25,5 % OK" },
]

const STEPS = [
  {
    title: "Pudota kuitit ja PDF-laskut",
    text: "Raahaa kerralla kymmeniä tiedostoja tietokoneelta tai puhelimen selaimesta.",
  },
  {
    title: "Tekoäly lukee ja ehdottaa",
    text: "Poimii ehdotuksen päivämäärästä, myyjästä, loppusummasta ja ALV-osuudesta sekä merkitsee puuttuvat tiedot.",
  },
  {
    title: "Lataa ZIP ja Excel-yhteenveto",
    text: "Saat numeroidut tiedostot ja valmiin taulukon suoraan kirjanpitäjälle toimitettavaksi.",
  },
]

const BENEFITS = [
  {
    title: "Toimii suoraan selaimessa",
    text: "Ei sovellusten lataamista tai monimutkaisia tilitoimistokytköksiä. Käytä missä ja milloin vain.",
  },
  {
    title: "Kirjanpitäjä kiittää",
    text: "Kun tositteet on numeroitu ja nimetty, kirjanpitäjä saa tarkistettavan aineiston yhdessä paketissa.",
  },
  {
    title: "Säästä aikaa ja tilitoimiston laskussa",
    text: "Vähennä turhaa manuaalista selvitystyötä kuun vaihteessa.",
  },
]

export function PublicHome({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <>
      <main>
        <section className="relative isolate">
          <HeroLedger />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="text-left">
            <h1 className="max-w-xl font-serif text-3xl leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
              Sähköiset ja paperiset kuitit kirjanpitoon sekunneissa.
            </h1>
            <p className="mt-5 max-w-xl text-left text-base leading-7 text-muted">
              Pudota PDF-laskut tai puhelimella kuvatut paperikuitit selaimeen. Tekoäly ehdottaa
              ALV-erittelyä, nimeää tositteet ja kokoaa ZIP-paketin. Tarkista luvut ennen kirjanpitoon
              vientiä.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href={signedIn ? "/tyopoyta" : "/login"} className={buttonPrimary}>
                {signedIn ? "Avaa kuittityöpöytä" : "Kokeile 7 pv maksutta"}
              </Link>
              <a href="#ominaisuudet" className={buttonSecondary}>
                Katso miten se toimii
              </a>
            </div>
            <p className="mt-5 text-left text-sm text-ink">
              <a href="mailto:kuittivelho@gmail.com" className="font-medium underline underline-offset-4">
                kuittivelho@gmail.com
              </a>
            </p>
          </div>

          <aside aria-label="Esimerkki tiedostonimien muutoksesta" className="relative z-10">
            <div
              className="absolute -inset-4 -z-10 rounded-[2.4rem] bg-[radial-gradient(circle_at_20%_15%,rgba(197,160,89,0.38),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(17,50,39,0.16),transparent_46%)]"
              aria-hidden="true"
            />
            <div className="rounded-[1.8rem] border border-white/80 bg-white/55 p-2 shadow-[0_30px_70px_-36px_rgba(17,50,39,0.65)] backdrop-blur-md">
              <div className="rounded-[1.4rem] border border-gold/30 bg-card/95 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 text-left">
                  <p className="text-sm font-medium text-ink">Ennen → Jälkeen</p>
                  <p className="text-sm text-muted">Esimerkki</p>
                </div>

                <div className="mt-5">
                  <p className="text-left text-sm text-muted">Ennen</p>
                  <ul className="mt-3 grid gap-2">
                    {BEFORE.map((name) => (
                      <li
                        key={name}
                        className="rounded-xl border border-dashed border-line bg-paper/80 px-3 py-2.5 font-mono text-sm text-muted"
                      >
                        <WrappedName name={name} />
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="my-5 flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-gold/60" />
                  <span className="flex size-8 items-center justify-center rounded-lg border border-[#E2DDD5] text-forest">
                    <ArrowRight className="size-4" />
                  </span>
                  <span className="h-px flex-1 bg-gold/60" />
                </div>

                <div>
                  <p className="text-left text-sm text-forest">Jälkeen</p>
                  <ul className="mt-3 grid gap-2">
                    {AFTER.map((file) => (
                      <li
                        key={file.name}
                        className="rounded-xl border border-line bg-white px-3 py-2.5"
                      >
                        <p className="font-mono text-[0.8rem] leading-5 text-ink sm:text-sm">
                          <WrappedName name={file.name} />
                        </p>
                        <p className="mt-1 text-xs font-medium tracking-wide text-ok">{file.note}</p>
                      </li>
                    ))}
                    <li className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5 font-mono text-sm text-forest">
                      yhteenveto.xlsx
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </aside>
          </div>
        </section>

        <section id="ominaisuudet" className="scroll-mt-24 border-t border-line/80 bg-white/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 text-left sm:py-20">
            <h2 className="max-w-2xl font-serif text-3xl tracking-tight sm:text-4xl">
              Kolme askelta valmiiseen kirjanpitoaineistoon
            </h2>
            <MobileSnapRow
              as="ol"
              label="Näin se toimii"
              className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 -mx-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:border md:border-[#E2DDD5] md:px-0 md:pb-0"
            >
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className={`w-[84vw] max-w-[330px] shrink-0 snap-center bg-card px-5 py-6 max-md:rounded-lg max-md:border max-md:border-[#E2DDD5] md:w-auto md:max-w-none md:bg-transparent md:px-6 md:py-7 ${
                    index === 0 ? "md:border-r md:border-b md:border-[#E2DDD5]" : ""
                  } ${index === 1 ? "md:border-b md:border-[#E2DDD5]" : ""} ${
                    index === 2 ? "md:col-span-2" : ""
                  }`}
                >
                  <p className="font-serif text-2xl text-forest">0{index + 1}</p>
                  <h3 className="mt-3 font-serif text-2xl leading-snug">{step.title}</h3>
                  <p className="mt-2 max-w-prose text-left text-sm leading-7 text-muted">{step.text}</p>
                  <div className="md:hidden">
                    <StepPreview index={index} />
                  </div>
                </li>
              ))}
            </MobileSnapRow>
          </div>
        </section>

        <section className="relative isolate">
          <BenefitsWatermark />
          <div className="relative mx-auto w-full max-w-6xl px-4 py-16 text-left sm:py-20">
          <h2 className="max-w-xl font-serif text-3xl tracking-tight sm:text-4xl">
            Selkeä aineisto ilman ylimääräistä työtä
          </h2>
          <MobileSnapRow
            label="Yrittäjälle"
            className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 -mx-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:hidden"
          >
            {BENEFITS.map((item) => (
              <article
                key={item.title}
                className="w-[84vw] max-w-[330px] shrink-0 snap-center rounded-lg border border-[#E2DDD5] bg-card px-5 py-6"
              >
                <h3 className="font-serif text-2xl leading-snug">{item.title}</h3>
                <p className="mt-3 text-left text-sm leading-7 text-muted">{item.text}</p>
              </article>
            ))}
          </MobileSnapRow>
          <div className="mt-8 hidden border border-[#E2DDD5] md:grid md:grid-cols-2">
            {BENEFITS.map((item, index) => (
              <article
                key={item.title}
                className={`px-6 py-7 ${index === 0 ? "border-r border-b border-[#E2DDD5]" : ""} ${
                  index === 1 ? "border-b border-[#E2DDD5]" : ""
                } ${index === 2 ? "col-span-2" : ""}`}
              >
                <h3 className="font-serif text-2xl leading-snug">{item.title}</h3>
                <p className="mt-2 max-w-prose text-left text-sm leading-7 text-muted">{item.text}</p>
              </article>
            ))}
          </div>
          </div>
        </section>

        <ExcelShowcase />

        <PricingSection />

        <section id="ukk" className="scroll-mt-24 mx-auto w-full max-w-6xl px-4 pb-20 text-left">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
            Lyhyet vastaukset ennen kuin aloitat
          </h2>
          <div className="mt-8">
            <FaqAccordion />
          </div>
        </section>
      </main>
    </>
  )
}
