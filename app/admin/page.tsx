import { redirect } from "next/navigation"
import { Suspense } from "react"
import { isAdminEmail } from "@/lib/auth-policy"
import { loadAdminDashboard, type AdminDashboard } from "@/lib/admin-data"
import { subscriptionLabel } from "@/lib/billing"
import { getSessionUser } from "@/lib/session"

export const metadata = { title: "Ylläpito" }

function AdminFallback() {
  return <div className="panel h-48 animate-pulse" />
}

function formatCount(value: number): string {
  return new Intl.NumberFormat("fi-FI").format(value)
}

function AdminTable({ data }: { data: AdminDashboard }) {
  return (
    <div className="grid gap-6">
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Käyttäjiä yhteensä" value={formatCount(data.totalUsers)} />
        <Stat label="Maksavia Pro-asiakkaita" value={formatCount(data.proCustomers)} />
        <Stat label="Käsiteltyjä kuitteja yhteensä" value={formatCount(data.totalReceipts)} />
      </section>
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">Käyttäjät ja tilaukset</caption>
            <thead className="bg-paper text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Nimi</th>
                <th className="px-4 py-3 font-medium">Sähköposti</th>
                <th className="px-4 py-3 font-medium">Tilauksen tila</th>
                <th className="px-4 py-3 font-medium">Kuitteja</th>
                <th className="px-4 py-3 font-medium">Stripe-asiakastunnus</th>
              </tr>
            </thead>
            <tbody>
              {data.users.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-muted" colSpan={5}>
                    Ei käyttäjiä.
                  </td>
                </tr>
              ) : (
                data.users.map((user) => (
                  <tr key={user.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{user.full_name ?? "—"}</td>
                    <td className="px-4 py-3 break-all">{user.email ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="block">{subscriptionLabel(user.subscription_status, user.is_pro)}</span>
                      <span className="text-xs text-muted">{user.subscription_status}</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatCount(user.receipts_used)}</td>
                    <td className="px-4 py-3 font-mono text-xs break-all">
                      {user.stripe_customer_id ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {data.truncated ? (
        <p className="text-sm text-muted">Näytetään 5000 viimeisintä käyttäjää. Luvut yläpuolella ovat kokonaisia.</p>
      ) : null}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="panel px-4 py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-serif text-3xl tabular-nums">{value}</p>
    </article>
  )
}

async function AdminGate() {
  const user = await getSessionUser()
  if (!isAdminEmail(user?.email, process.env.ADMIN_EMAIL)) redirect("/")

  let data: AdminDashboard | null = null
  try {
    data = await loadAdminDashboard()
  } catch {
    console.error("admin load failed")
  }

  if (!data) {
    return (
      <p role="alert" className="panel px-5 py-5 text-sm">
        Ylläpitotietoja ei saatu haettua. Tarkista palvelinavain ja tietokantaskeema.
      </p>
    )
  }

  return (
    <>
      <header className="max-w-2xl">
        <p className="text-sm tracking-[0.18em] text-gold uppercase">Ylläpito</p>
        <h1 className="mt-2 font-serif text-4xl">Käyttäjät ja tilaukset</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Tiedot haetaan palvelinavaimella. Tavallinen käyttäjä näkee vain oman profiilinsa.
        </p>
      </header>
      <div className="mt-8">
        <AdminTable data={data} />
      </div>
    </>
  )
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <Suspense fallback={<AdminFallback />}>
        <AdminGate />
      </Suspense>
    </main>
  )
}
