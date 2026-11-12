import { Suspense } from "react"
import { ReceiptWorkspace } from "@/components/receipt-workspace"
import { getOwnProfile, getSessionUser } from "@/lib/session"
import Link from "next/link"

function Hero() {
  return (
    <section className="max-w-3xl">
      <p className="text-sm tracking-[0.18em] text-gold uppercase">Suomalaiset kuitit</p>
      <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
        Nimeä kuitit ja laskut kirjanpitoon sekunneissa
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">
        Lataa PDF-, JPG- tai PNG-kuitti. KuittiVelho lukee summan ja ALVin, varoittaa puuttuvista
        tiedoista ja pakkaa nimetyn aineiston ZIP-tiedostoksi.
      </p>
      <ul className="mt-6 grid gap-2 text-sm text-ink sm:grid-cols-3">
        <li className="rounded-2xl border border-line bg-card px-3 py-3">PDF, JPG ja PNG</li>
        <li className="rounded-2xl border border-line bg-card px-3 py-3">Kirjanpitokelpoisuuden tarkistus</li>
        <li className="rounded-2xl border border-line bg-card px-3 py-3">ZIP ja yhteenveto.csv</li>
      </ul>
    </section>
  )
}

function PanelSkeleton() {
  return <div className="panel mt-8 h-48 animate-pulse" />
}

async function HomeSession({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  const params = await searchParams
  const user = await getSessionUser()
  if (!user) {
    return (
      <section className="panel mt-8 px-6 py-6">
        <h2 className="font-serif text-2xl">Aloita kirjautumalla</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Ilmaiseen tiliin kuuluu viisi kuittia. Sen jälkeen rajaton käyttö on 14,90 € / kk.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex h-12 items-center rounded-xl bg-forest px-5 font-semibold text-white"
        >
          Kirjaudu sisään
        </Link>
      </section>
    )
  }

  const profile = await getOwnProfile(user.id)
  if (!profile) {
    return (
      <p className="panel mt-8 px-6 py-6 text-sm leading-6" role="status">
        Käyttäjäprofiilia ei löydy. Jos rekisteröidyit juuri, päivitä sivu hetken kuluttua.
      </p>
    )
  }

  const checkout = params.checkout === "success" || params.checkout === "cancel" ? params.checkout : null

  return (
    <ReceiptWorkspace
      receiptsUsed={profile.receipts_used}
      isPro={profile.is_pro}
      checkout={checkout}
    />
  )
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 pb-20">
      <Hero />
      <Suspense fallback={<PanelSkeleton />}>
        <HomeSession searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
