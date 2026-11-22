import { redirect } from "next/navigation"
import { Suspense } from "react"
import { connection } from "next/server"
import { DeleteAccountButton } from "@/components/delete-account-button"
import { ReceiptWorkspace } from "@/components/receipt-workspace"
import { getOwnProfile, getSessionUser } from "@/lib/session"

export const metadata = {
  title: "Työpöytä",
  description: "Käsittele kuitit ja lataa kirjanpidon Excel-yhteenveto.",
}

function DeskFallback() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16">
      <div className="h-8 w-48 animate-pulse rounded-full bg-line" />
      <div className="mt-6 h-16 max-w-xl animate-pulse rounded-2xl bg-line" />
      <div className="panel mt-10 h-56 animate-pulse" />
    </main>
  )
}

async function DeskSession({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  await connection()
  const params = await searchParams
  const user = await getSessionUser()
  if (!user) redirect("/login")

  const profile = await getOwnProfile(user.id)
  if (!profile) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <p className="panel px-6 py-6 text-sm leading-6" role="status">
          Käyttäjäprofiilia ei löydy. Jos rekisteröidyit juuri, päivitä sivu hetken kuluttua.
        </p>
      </main>
    )
  }

  const checkout = params.checkout === "success" || params.checkout === "cancel" ? params.checkout : null

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 pb-20">
      <section className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Työpöytä</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
          Nimeä kuitit ja laskut kirjanpitoon sekunneissa
        </h1>
      </section>
      <ReceiptWorkspace
        receiptsUsed={profile.receipts_used}
        isPro={profile.is_pro}
        plan={profile.plan}
        createdAt={profile.created_at}
        checkout={checkout}
      />
      <DeleteAccountButton />
    </main>
  )
}

export default function DeskPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  return (
    <Suspense fallback={<DeskFallback />}>
      <DeskSession searchParams={searchParams} />
    </Suspense>
  )
}
