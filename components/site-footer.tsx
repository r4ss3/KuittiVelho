"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Check, Receipt } from "lucide-react"

const COLUMNS = [
  {
    title: "Palvelu",
    links: [
      { href: "/#ominaisuudet", label: "Ominaisuudet" },
      { href: "/hinnoittelu", label: "Hinnoittelu" },
      { href: "/tyopoyta", label: "Kuittityöpöytä" },
      { href: "/#ukk", label: "Usein kysyttyä" },
    ],
  },
  {
    title: "Kirjanpitäjille & Yrittäjille",
    links: [
      { href: "/#ominaisuudet", label: "Kirjanpitolain vaatimukset" },
      { href: "/login", label: "Aloita 7 pv kokeilu" },
    ],
  },
  {
    title: "Laki",
    links: [
      { href: "/kayttoehdot", label: "Käyttöehdot" },
      { href: "/tietosuoja", label: "Tietosuojaseloste" },
    ],
  },
] as const

export function SiteFooter() {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.includes("@")) return
    setDone(true)
  }

  return (
    <footer className="bg-forest-deep text-paper">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-2xl tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
              <Receipt className="size-4" aria-hidden="true" />
            </span>
            KuittiVelho
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 text-paper/75">
            Tekoälypohjainen kuittien nimeäjä ja kirjanpitolain mukainen tositeluettelo suomalaisille
            yrittäjille.
          </p>
          <ul className="mt-5 grid gap-1.5 text-sm text-paper/85">
            <li>
              <a href="mailto:tuki@kuittivelho.fi" className="underline-offset-4 hover:text-white hover:underline">
                tuki@kuittivelho.fi
              </a>
            </li>
            <li>Y-tunnus: 0000000-0</li>
          </ul>
          <ul className="mt-5 grid gap-2 text-sm text-paper/85">
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              Mukautettu suomalaiseen kirjanpitolakiin
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
              GDPR-yhteensopiva EU-tietoturva
            </li>
          </ul>

          <form
            onSubmit={subscribe}
            className="mt-8 max-w-md rounded-2xl bg-forest p-4 ring-1 ring-gold/45"
          >
            <p className="font-serif text-xl">Uutiskirje</p>
            <p className="mt-1 text-sm leading-6 text-paper/75">
              Lyhyet vinkit tositteisiin ja ALV-erittelyyn. Ei viikoittaista postitulvaa.
            </p>
            {done ? (
              <p role="status" className="mt-4 text-sm leading-6 text-gold">
                Kiitos. Osoite {email} on vastaanotettu uutiskirjeeseen.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">
                  Sähköpostiosoite
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="sähköposti@yritys.fi"
                  className="h-11 min-w-0 flex-1 rounded-full bg-paper px-4 text-sm text-ink outline-none"
                />
                <button
                  type="submit"
                  className="h-11 rounded-full bg-gold px-5 text-sm font-semibold text-forest hover:bg-[#d4b56e]"
                >
                  Lähetä
                </button>
              </div>
            )}
          </form>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">{column.title}</p>
              <ul className="mt-4 grid gap-2.5 text-sm">
                {column.links.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="text-paper/80 underline-offset-4 hover:text-white hover:underline">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-sm text-paper/60">
          © 2026 KuittiVelho. Kaikki oikeudet pidätetään.
        </p>
      </div>
    </footer>
  )
}
