import Link from "next/link"
import { UnsubscribeForm } from "@/components/unsubscribe-form"

export const metadata = {
  title: "Peru uutiskirje",
  description: "Peru KuittiVelhon uutiskirje sähköpostiosoitteella.",
}

export default function UnsubscribePage() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-16">
      <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Uutiskirje</p>
      <h1 className="mt-3 font-serif text-4xl tracking-tight">Peru uutiskirje</h1>
      <p className="mt-4 text-sm leading-7 text-muted">
        Anna osoite, jolla tilasit uutiskirjeen. Jos osoite on listalla, merkitsemme sen perutuksi.
        Vastaamme samalla viestillä myös silloin, kun osoitetta ei löydy.
      </p>
      <UnsubscribeForm />
      <p className="mt-6 text-sm">
        <Link href="/tietosuoja" className="text-forest underline-offset-4 hover:underline">
          Tietosuojaseloste
        </Link>
      </p>
    </main>
  )
}
