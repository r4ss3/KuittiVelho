import Link from "next/link"
import { ArrowRight, BadgeCheck, Clock3, FileArchive, PiggyBank, ScanText, Upload } from "lucide-react"
import { FaqAccordion } from "@/components/faq-accordion"
import { BenefitsWatermark, CtaLineArt, ExcelShowcase, HeroLedger, StepPreview } from "@/components/home-visuals"
import { MobileSnapRow } from "@/components/mobile-snap-row"
import { PricingSection } from "@/components/pricing-section"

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
    icon: Upload,
    title: "Pudota kuitit ja PDF-laskut",
    text: "Raahaa kerralla kymmeniä tiedostoja tietokoneelta tai puhelimen selaimesta.",
  },
  {
    icon: ScanText,
    title: "Tekoäly lukee ja ehdottaa",
    text: "Poimii ehdotuksen päivämäärästä, myyjästä, loppusummasta ja ALV-osuudesta sekä merkitsee puuttuvat tiedot.",
  },
  {
    icon: FileArchive,
    title: "Lataa ZIP ja Excel-yhteenveto",
    text: "Saat numeroidut tiedostot ja valmiin taulukon suoraan kirjanpitäjälle toimitettavaksi.",
  },
]

const BENEFITS = [
  {
    icon: Clock3,
    title: "Toimii suoraan selaimessa",
    text: "Ei sovellusten lataamista tai monimutkaisia tilitoimistokytköksiä. Käytä missä ja milloin vain.",
  },
  {
    icon: BadgeCheck,
    title: "Kirjanpitäjä kiittää",
    text: "Kun tositteet on numeroitu ja nimetty, kirjanpitäjä saa tarkistettavan aineiston yhdessä paketissa.",
  },
  {
    icon: PiggyBank,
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
          <div>
            <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">
              Älykäs tositeautomaatio
            </p>
            <h1 className="mt-4 max-w-xl font-serif text-4xl leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Sähköiset ja paperiset kuitit kirjanpitoon sekunneissa.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-muted sm:text-lg">
              Pudota PDF-laskut tai puhelimella kuvatut paperikuitit selaimeen. Tekoäly ehdottaa
              ALV-erittelyä, nimeää tositteet ja kokoaa ZIP-paketin. Tarkista luvut ennen kirjanpitoon
              vientiä.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={signedIn ? "/tyopoyta" : "/login"}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 font-semibold text-white hover:bg-forest-deep"
              >
                {signedIn ? "Avaa kuittityöpöytä" : "Kokeile 7 pv maksutta"}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#ominaisuudet"
                className="inline-flex h-12 items-center justify-center rounded-full border border-forest/15 bg-white/70 px-6 font-semibold text-forest hover:border-gold"
              >
                Katso miten se toimii
              </a>
            </div>
          </div>

          <aside aria-label="Esimerkki tiedostonimien muutoksesta" className="relative z-10">
            <div
              className="absolute -inset-4 -z-10 rounded-[2.4rem] bg-[radial-gradient(circle_at_20%_15%,rgba(197,160,89,0.38),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(17,50,39,0.16),transparent_46%)]"
              aria-hidden="true"
            />
            <div className="rounded-[1.8rem] border border-white/80 bg-white/55 p-2 shadow-[0_30px_70px_-36px_rgba(17,50,39,0.65)] backdrop-blur-md">
              <div className="rounded-[1.4rem] border border-gold/30 bg-card/95 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[0.7rem] font-semibold tracking-[0.24em] text-gold uppercase">
                    Ennen → Jälkeen
                  </p>
                  <p className="text-[0.7rem] tracking-[0.16em] text-muted uppercase">Esimerkki</p>
                </div>

                <div className="mt-5">
                  <p className="text-xs tracking-[0.18em] text-muted uppercase">Ennen</p>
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
                  <span className="flex size-8 items-center justify-center rounded-full border border-gold/50 text-gold">
                    <ArrowRight className="size-4" />
                  </span>
                  <span className="h-px flex-1 bg-gold/60" />
                </div>

                <div>
                  <p className="text-xs tracking-[0.18em] text-forest uppercase">Jälkeen</p>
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

        <section id="ominaisuudet" className="scroll-mt-8 border-t border-line/80 bg-white/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-20">
            <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Näin se toimii</p>
            <h2 className="mt-3 max-w-2xl font-serif text-3xl tracking-tight sm:text-4xl">
              Kolme askelta valmiiseen kirjanpitoaineistoon
            </h2>
            <MobileSnapRow
              as="ol"
              label="Näin se toimii"
              className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 -mx-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0"
            >
              {STEPS.map((step, index) => {
                const Icon = step.icon
                return (
                  <li
                    key={step.title}
                    className="w-[84vw] max-w-[330px] shrink-0 snap-center rounded-[1.6rem] border border-line bg-card px-6 py-7 md:w-auto md:max-w-none"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-3xl text-gold">0{index + 1}</span>
                      <Icon className="size-5 text-forest" aria-hidden="true" />
                    </div>
                    <h3 className="mt-6 font-serif text-2xl leading-snug">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-muted">{step.text}</p>
                    <StepPreview index={index} />
                  </li>
                )
              })}
            </MobileSnapRow>
          </div>
        </section>

        <section className="relative isolate">
          <BenefitsWatermark />
          <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:py-20">
          <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Yrittäjälle</p>
          <h2 className="mt-3 max-w-xl font-serif text-3xl tracking-tight sm:text-4xl">
            Selkeä aineisto ilman ylimääräistä työtä
          </h2>
          <MobileSnapRow
            label="Yrittäjälle"
            className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 -mx-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:hidden"
          >
            {BENEFITS.map((item) => {
              const Icon = item.icon
              return (
                <article
                  key={item.title}
                  className="w-[84vw] max-w-[330px] shrink-0 snap-center rounded-[1.6rem] border border-line bg-card px-6 py-8"
                >
                  <Icon className="size-5 text-gold" aria-hidden="true" />
                  <h3 className="mt-5 font-serif text-2xl leading-snug">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted">{item.text}</p>
                </article>
              )
            })}
          </MobileSnapRow>
          <div className="mt-10 hidden overflow-hidden rounded-[1.8rem] border border-line bg-card md:grid md:grid-cols-3">
            {BENEFITS.map((item, index) => {
              const Icon = item.icon
              return (
                <article
                  key={item.title}
                  className={`px-6 py-8 sm:px-7 ${index > 0 ? "border-t border-line md:border-t-0 md:border-l" : ""}`}
                >
                  <Icon className="size-5 text-gold" aria-hidden="true" />
                  <h3 className="mt-5 font-serif text-2xl leading-snug">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted">{item.text}</p>
                </article>
              )
            })}
          </div>
          </div>
        </section>

        <ExcelShowcase />

        <PricingSection />

        <section className="px-4 pb-16 sm:pb-20">
          <div className="mx-auto w-full max-w-6xl rounded-[2rem] bg-gold p-px shadow-[0_28px_70px_-40px_rgba(17,50,39,0.8)]">
            <div className="relative overflow-hidden rounded-[2rem] bg-forest px-6 py-12 text-paper sm:px-12 sm:py-16">
              <CtaLineArt />
              <div className="relative max-w-3xl">
                <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Seitsemän päivää maksutta</p>
                <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-5xl">
                  Kokeile KuittiVelhoa maksutta
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-8 text-paper/80 sm:text-lg">
                  Aloita 7 päivän ilmaisella kokeilulla ilman korttia. Päivitä pakettia milloin vain.
                </p>
                <Link
                  href={signedIn ? "/tyopoyta" : "/login"}
                  className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-gold px-6 font-semibold text-forest hover:bg-[#d4b56e]"
                >
                  {signedIn ? "Avaa kuittityöpöytä" : "Aloita 7 pv kokeilu"}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="ukk" className="scroll-mt-8 mx-auto w-full max-w-6xl px-4 pb-20">
          <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Usein kysyttyä</p>
          <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">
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
