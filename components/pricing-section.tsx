import Link from "next/link"
import { Check } from "lucide-react"
import { MobileSnapRow } from "@/components/mobile-snap-row"

type Feature = { text: string; emphasis?: boolean }

type Card = {
  name: string
  price: string
  period: string
  description: string
  highlight: string | null
  badge: string | null
  badgeTone: "gold" | "forest"
  cta: string
  featured: boolean
  features: Feature[]
  href: string
}

const CARDS: Card[] = [
  {
    name: "Yrityslisenssi",
    price: "149 €",
    period: "",
    description: "Maksa kerran, käytä rajattomasti ilman kuukausimaksuja",
    highlight: "kertamaksu",
    badge: "Helpoin yrityksille",
    badgeTone: "gold",
    cta: "Tilaa yrityslisenssi →",
    featured: false,
    href: "/yrityslisenssi",
    features: [
      { text: "Rajattomasti kuitteja", emphasis: true },
      { text: "Suomalainen kirjanpito-Excel (yhteenveto.xlsx) ja ZIP-paketti" },
      { text: "Kaikki 18 kirjanpitotiliä" },
      { text: "Maksu yrityslaskulla. Kokeilua ei veloiteta." },
    ],
  },
  {
    name: "Pienyrittäjä",
    price: "2,95 €",
    period: "/ kk",
    description: "Sopii toiminimelle ja kevytyrittäjälle",
    highlight: "Ei erillistä kappalehintaa",
    badge: null,
    badgeTone: "forest",
    cta: "Aloita 7 pv ilmainen kokeilu",
    featured: false,
    href: "/login",
    features: [
      { text: "200 kuittia / kk" },
      { text: "Kaikki 18 kirjanpitotiliä (myös pienhankinnat ja myynnit)" },
      { text: "ALV-erittely ja veroton hinta" },
      { text: "Valmis Excel-tositeluettelo" },
    ],
  },
  {
    name: "Yrittäjä",
    price: "4,95 €",
    period: "/ kk",
    description: "Sopii säännölliseen kuukausikirjanpitoon",
    highlight: "Ei erillistä kappalehintaa",
    badge: null,
    badgeTone: "forest",
    cta: "Aloita 7 pv ilmainen kokeilu",
    featured: false,
    href: "/login",
    features: [
      { text: "500 kuittia / kk" },
      { text: "Kaikki Pienyrittäjä-paketin ominaisuudet" },
      { text: "Nopeampi rinnakkaiskäsittely isoille kuittinipuille" },
      { text: "Kuukausittainen nollaantuva kiintiö" },
    ],
  },
  {
    name: "Pro / Rajaton",
    price: "7,95 €",
    period: "/ kk",
    description: "Sopii tilitoimistoille ja paljon ostaville",
    highlight: "Rajaton määrä kuitteja",
    badge: null,
    badgeTone: "forest",
    cta: "Aloita 7 pv ilmainen kokeilu",
    featured: false,
    href: "/login",
    features: [
      { text: "Rajattomasti kuitteja / kk" },
      { text: "Kaikki Yrittäjä-paketin ominaisuudet" },
      { text: "Ensisijainen tekoälykapasiteetti" },
      { text: "Prioriteettituki sähköpostilla" },
    ],
  },
]

export function PricingSection({ titleAs = "h2" }: { titleAs?: "h1" | "h2" }) {
  const Title = titleAs

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-20">
      <div className="max-w-2xl text-left">
        <Title className="font-serif text-3xl tracking-tight sm:text-4xl">
          Selkeä hinnoittelu jokaiseen kokoluokkaan
        </Title>
        <p className="mt-4 max-w-prose text-left text-base leading-7 text-muted">
          Kokeile kaikkia ominaisuuksia 7 päivää maksutta ilman maksukorttia — tai tilaa rajaton
          yrityslisenssi kertamaksulla.
        </p>
        <p className="mt-4 text-left text-sm text-ink">
          <a href="mailto:kuittivelho@gmail.com" className="font-medium underline underline-offset-4">
            kuittivelho@gmail.com
          </a>
        </p>
      </div>

      <MobileSnapRow
        label="Hinnoittelu"
        className="mt-10 flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto px-4 pt-4 pb-4 -mx-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-1 md:overflow-visible md:px-0 md:pt-4 md:pb-0 lg:grid-cols-4"
      >
        {CARDS.map((card) => {
          const filled = card.featured || card.href === "/yrityslisenssi"
          const buttonClass = `relative z-30 mt-5 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-center text-sm leading-5 font-semibold ${
            filled
              ? "bg-forest text-white hover:bg-forest-deep"
              : "border border-[#E2DDD5] bg-white text-forest hover:border-forest"
          }`
          return (
            <article
              key={card.name}
              className={`relative flex w-[84vw] max-w-[320px] shrink-0 snap-center flex-col rounded-lg border border-[#E2DDD5] bg-card px-5 py-6 text-left md:w-auto md:max-w-none ${
                card.href === "/yrityslisenssi" ? "border-forest" : ""
              }`}
            >
              {card.badge ? (
                <p className="absolute -top-3 left-5 rounded-md bg-gold px-2.5 py-1 text-xs font-semibold text-forest">
                  {card.badge}
                </p>
              ) : null}
              <h3 className="min-h-8 font-serif text-2xl">{card.name}</h3>
              <p className="mt-2 min-h-[4.5rem] text-sm leading-6 text-muted">{card.description}</p>
              <p className="mt-4 font-mono text-4xl font-bold tracking-tight tabular-nums">
                {card.price}
                {card.period ? (
                  <span className="ml-1 font-sans text-sm font-medium text-muted">{card.period}</span>
                ) : null}
              </p>
              {card.highlight ? (
                <p className="mt-3 text-sm font-medium text-forest">{card.highlight}</p>
              ) : (
                <p className="mt-3 text-sm text-transparent select-none" aria-hidden="true">
                  &nbsp;
                </p>
              )}
              <Link
                href={card.href}
                className={buttonClass}
                aria-label={card.href === "/login" ? `${card.cta}: ${card.name}` : undefined}
              >
                {card.cta}
              </Link>
              <ul className="mt-6 grid gap-3 text-sm leading-6">
                {card.features.map((feature) => (
                  <li key={feature.text} className="flex gap-2">
                    <Check className="mt-1 size-4 shrink-0 text-forest" aria-hidden="true" />
                    <span className={feature.emphasis ? "font-semibold" : undefined}>{feature.text}</span>
                  </li>
                ))}
              </ul>
            </article>
          )
        })}
      </MobileSnapRow>
      <div className="mt-8 max-w-3xl text-sm leading-7 text-muted">
        <p>
          Hinnat ovat 2,95 €, 4,95 € ja 7,95 € kuukaudessa sekä yrityslisenssin 149 €:n kertamaksu.
          Kuluttajakaupassa hintaan sisältyy arvonlisävero. Yrityslaskulla vero eritellään laskulle.
          Kuukausitilaus uusiutuu, kunnes se peruutetaan. Peruutusohje ja 14 päivän kuluttajan
          peruutusoikeus, siltä osin kuin se soveltuu, ovat{" "}
          <Link href="/kayttoehdot" className="text-forest underline-offset-4 hover:underline">
            käyttöehdoissa
          </Link>
          .
        </p>
      </div>
    </section>
  )
}
