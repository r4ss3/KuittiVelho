"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

const STORAGE_KEY = "kuittivelho-cookie-choice"

export function CookieNotice() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved !== "necessary" && saved !== "all") setVisible(true)
    } catch {
      setVisible(true)
    }
  }, [])

  function choose(value: "necessary" | "all") {
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Valinta jää voimaan tälle sivulataukselle, vaikka tallennus olisi estetty.
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
      <section
        aria-label="Evästeet"
        className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-2xl border border-line bg-card p-4 shadow-[0_24px_50px_-32px_rgba(17,50,39,0.55)] sm:p-5"
      >
        <div>
          <h2 className="font-serif text-xl tracking-tight">Evästeet</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Välttämättömät evästeet pitävät kirjautumisen ja istunnon voimassa. Valinnaisia
            analytiikkaevästeitä ei ole käytössä. Valinta tallennetaan selaimeen, jotta analytiikkaa ei
            kytketä ilman suostumusta.{" "}
            <Link href="/tietosuoja#evasteet" className="text-forest underline-offset-4 hover:underline">
              Lue evästeistä
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => choose("necessary")}
            className="h-11 rounded-full border border-forest px-4 text-sm font-semibold text-forest hover:bg-paper"
          >
            Hyväksy välttämättömät
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="h-11 rounded-full bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-deep"
          >
            Hyväksy kaikki
          </button>
        </div>
      </section>
    </div>
  )
}
