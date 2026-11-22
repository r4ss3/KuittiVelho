import { Suspense } from "react"
import { connection } from "next/server"
import { Check } from "lucide-react"
import { LicenseOrderForm } from "@/components/license-order-form"
import { getSessionUser } from "@/lib/session"

export const metadata = {
  title: "Yrityslisenssi",
  description: "Tilaa KuittiVelhon rajaton yrityslisenssi 149 € kertamaksulla yrityslaskulla.",
}

const INCLUDED = [
  "Rajattomasti kuitteja",
  "Suomalainen kirjanpito-Excel (yhteenveto.xlsx) ja ZIP-paketti",
  "Kaikki 18 kirjanpitotiliä",
  "Ei kuukausimaksua eikä uusiutuvaa tilausta",
  "7 päivän ilmainen kokeilu kuuluu mukaan",
]

function FormFallback() {
  return <div className="panel h-96 animate-pulse" />
}

async function OrderForm() {
  await connection()
  const user = await getSessionUser()
  return <LicenseOrderForm defaultEmail={user?.email ?? ""} />
}

export default function LicenseOrderPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl items-start gap-6 px-4 py-8 sm:gap-8 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
      <section className="order-2 rounded-[1.8rem] bg-forest p-6 text-paper sm:p-8 lg:order-1">
        <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Yrityslisenssi</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">149 € kertamaksu</h1>
        <p className="mt-4 text-base leading-7 text-paper/85">
          Maksa kerran ja käytä KuittiVelhoa rajattomasti ilman kuukausimaksuja.
        </p>
        <ul className="mt-8 grid gap-3 text-sm leading-6">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-2">
              <Check className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="order-1 lg:order-2">
        <Suspense fallback={<FormFallback />}>
          <OrderForm />
        </Suspense>
      </div>
    </main>
  )
}
