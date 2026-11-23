import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { connection } from "next/server"
import { AccountDangerZone } from "@/components/account-danger-zone"
import { ProfileDetailsForm } from "@/components/profile-details-form"
import { ProfileSecurityForm } from "@/components/profile-security-form"
import { describeAccess, planTitle } from "@/lib/plans"
import { getOwnProfile, getSessionUser } from "@/lib/session"

export const metadata = {
  title: "Profiili",
  description: "Tilaus, yhteystiedot, salasana ja tilin poisto.",
}

function ProfileFallback() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <div className="h-8 w-40 animate-pulse rounded-full bg-line" />
      <div className="panel mt-6 h-40 animate-pulse" />
      <div className="panel mt-6 h-64 animate-pulse" />
    </main>
  )
}

function planHeadline(plan: ReturnType<typeof describeAccess>): string {
  if (plan.plan === "pro") return "Yrityslisenssi / Pro — Rajaton määrä kuitteja"
  if (plan.plan === "trial") return plan.daysLeft === 0 ? "Kokeilu on päättynyt" : "Kokeilu"
  return planTitle(plan.plan)
}

function usageLabel(plan: ReturnType<typeof describeAccess>["plan"]): string {
  if (plan === "trial") return "Käsiteltyjä kuitteja kokeilussa"
  if (plan === "pro") return "Käsiteltyjä kuitteja"
  return "Käsiteltyjä kuitteja tässä kuussa"
}

function SubscriptionCard({
  plan,
  isPro,
  receiptsUsed,
  createdAt,
}: {
  plan: string
  isPro: boolean
  receiptsUsed: number
  createdAt: string
}) {
  const access = describeAccess({ plan, isPro, receiptsUsed, createdAt })
  return (
    <section className="panel p-6 sm:p-8">
      <h2 className="font-serif text-2xl tracking-tight">Nykyinen tilaus</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="inline-block max-w-full rounded-2xl bg-forest px-3 py-2 text-sm leading-snug font-semibold text-paper">
            {planHeadline(access)}
          </p>
          {access.plan === "pro" ? null : <p className="mt-3 text-sm leading-6 text-muted">{access.label}</p>}
        </div>
        <p className="sm:text-right">
          <span className="block font-mono text-4xl tracking-tight tabular-nums">{access.used}</span>
          <span className="text-sm text-muted">{usageLabel(access.plan)}</span>
        </p>
      </div>
      <p className="mt-5 text-sm leading-6 text-muted">
        Korttitilausten itsepalveluportaali (Stripe) on tulossa pian. Yrityslisenssi- tai laskutusasioissa voit ottaa
        yhteyttä:{" "}
        <a className="underline underline-offset-4" href="mailto:kuittivelho@gmail.com">
          kuittivelho@gmail.com
        </a>
        . Paketit ovat sivulla{" "}
        <Link href="/hinnoittelu" className="underline underline-offset-4">
          Hinnoittelu
        </Link>
        .
      </p>
    </section>
  )
}

async function ProfileSession() {
  await connection()
  const user = await getSessionUser()
  if (!user) redirect("/login")

  const profile = await getOwnProfile(user.id)
  const email = profile?.email || user.email || ""

  return (
    <main className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-10 pb-20">
      <section>
        <p className="text-xs font-semibold tracking-[0.28em] text-gold uppercase">Profiili</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">Profiili ja asetukset</h1>
      </section>

      {profile ? (
        <>
          <SubscriptionCard
            plan={profile.plan}
            isPro={profile.is_pro}
            receiptsUsed={profile.receipts_used}
            createdAt={profile.created_at}
          />
          <ProfileDetailsForm
            fullName={profile.full_name ?? ""}
            companyName={profile.company_name ?? ""}
            businessId={profile.business_id ?? ""}
          />
        </>
      ) : (
        <p className="panel px-6 py-6 text-sm leading-6" role="status">
          Käyttäjäprofiilia ei löydy. Jos rekisteröidyit juuri, päivitä sivu hetken kuluttua.
        </p>
      )}

      <ProfileSecurityForm email={email} googleOnly={user.googleOnly} />
      <AccountDangerZone />
    </main>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileFallback />}>
      <ProfileSession />
    </Suspense>
  )
}
