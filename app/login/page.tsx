import { redirect } from "next/navigation"
import { Suspense } from "react"
import { connection } from "next/server"
import { ShieldCheck } from "lucide-react"
import { LoginForm } from "@/components/login-form"
import { getSessionUser } from "@/lib/session"

export const metadata = { title: "Kirjaudu" }

function LoginFallback() {
  return <div className="panel min-h-96 animate-pulse bg-card" />
}

async function LoginScreen({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  await connection()
  const params = await searchParams
  const user = await getSessionUser()
  if (user) redirect("/tyopoyta")
  return <LoginForm oauthError={params.error === "auth"} />
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <section className="rounded-3xl bg-forest px-6 py-8 text-paper sm:px-8">
        <p className="text-sm tracking-[0.18em] text-gold uppercase">KuittiVelho</p>
        <h2 className="mt-3 font-serif text-4xl leading-tight">
          Kuitit kirjanpitoon ilman kansioiden kaivelua.
        </h2>
        <ul className="mt-6 grid gap-3 text-sm leading-6 text-paper/90">
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Google- ja Microsoft-kirjautuminen pyytää vain sähköpostin ja profiilin.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Kuitteja ei tallenneta tietokantaan. Näet vain oman käyttörajan.
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Maksu tapahtuu Stripen kassalla.
          </li>
        </ul>
      </section>
      <Suspense fallback={<LoginFallback />}>
        <LoginScreen searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
