"use client"

import { useId, useState } from "react"
import { Minus, Plus } from "lucide-react"

const QUESTIONS = [
  {
    question: "Miten KuittiVelho toimii?",
    answer:
      "Pudotat PDF-laskun tai kuvan kuitista selaimeen. Tekoäly lukee päivämäärän, myyjän, loppusumman ja ALV-erittelyn, nimeää tositteen ja merkitsee puuttuvat tiedot. Sen jälkeen lataat ZIP-paketin, jossa on nimetyt tiedostot ja yhteenveto.xlsx (Excel).",
  },
  {
    question: "Kelpaavatko sekä sähköiset PDF-laskut että paperikuitit?",
    answer:
      "Kyllä. Voit ladata suoraan sähköpostista tallennetut PDF-laskut sekä puhelimella otetut valokuvat (JPG, PNG) paperikuiteista.",
  },
  {
    question: "Tallennetaanko kuittejani KuittiVelhon palvelimelle?",
    answer:
      "Kuitin kuvaa tai PDF:ää ei tallenneta tietokantaan. Tiedosto lähetetään hetkeksi tunnistukseen ja hävitetään pyynnön päätyttyä. Valmis ZIP ja Excel syntyvät omassa selaimessasi.",
  },
  {
    question: "Kenelle KuittiVelho sopii?",
    answer:
      "Toiminimiyrittäjille, osakeyhtiöille, kevytyrittäjille, yhdistyksille sekä pienille tilitoimistoille, jotka haluavat nopeuttaa tositteiden järjestelyä.",
  },
  {
    question: "Miten ilmainen kokeilu ja tilaus toimivat?",
    answer:
      "Saat 7 päivän ilmaisen kokeilun ilman korttia (enintään 30 kuittia). Sen jälkeen voit valita kuukausipaketin tai tilata rajattoman yrityslisenssin kertamaksulla laskulla.",
  },
] as const

export function FaqAccordion() {
  const baseId = useId()
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="divide-y divide-line border-y border-line">
      {QUESTIONS.map((item, index) => {
        const open = openIndex === index
        const panelId = `${baseId}-panel-${index}`
        const buttonId = `${baseId}-button-${index}`
        return (
          <div key={item.question}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIndex(open ? null : index)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && open) {
                    event.preventDefault()
                    setOpenIndex(null)
                  }
                }}
                className="flex w-full items-center justify-between gap-6 py-5 text-left font-serif text-xl tracking-tight sm:text-2xl"
              >
                {item.question}
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#E2DDD5] text-forest">
                  {open ? (
                    <Minus className="size-4" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                </span>
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open}>
              <p className="max-w-3xl pb-6 pr-12 text-sm leading-7 text-muted sm:text-base">{item.answer}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
