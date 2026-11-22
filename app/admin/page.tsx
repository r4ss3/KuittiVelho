import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { connection } from "next/server"
import {
  ActivateLicenseButton,
  DeleteLicenseOrderButton,
  MarkInvoiceSentButton,
} from "@/components/activate-license-button"
import { isAdminEmail } from "@/lib/auth-policy"
import { loadAdminDashboard, type AdminDashboard, type LicenseOrderRow } from "@/lib/admin-data"
import { subscriptionLabel } from "@/lib/billing"
import { getSessionUser } from "@/lib/session"

export const metadata = { title: "Ylläpito" }

type AdminTab = "pending" | "invoiced" | "activated" | "users"

const TABS: { id: AdminTab; label: string; empty: string }[] = [
  { id: "pending", label: "Uudet pyynnöt", empty: "Ei uusia pyyntöjä." },
  { id: "invoiced", label: "Lasku lähetetty", empty: "Ei lähetettyjä laskuja." },
  { id: "activated", label: "Maksetut & aktivoidut", empty: "Ei maksettuja ja aktivoituja lisenssejä." },
  { id: "users", label: "Käyttäjät", empty: "Ei käyttäjiä." },
]

function AdminFallback() {
  return <div className="panel h-48 animate-pulse" />
}

function formatCount(value: number): string {
  return new Intl.NumberFormat("fi-FI").format(value)
}

function formatWhen(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("fi-FI", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Helsinki",
  }).format(date)
}

function orderStatusLabel(status: LicenseOrderRow["status"]): string {
  if (status === "activated") return "Aktivoitu"
  if (status === "invoiced") return "Lasku lähetetty"
  return "Odottaa laskua"
}

function billingDetails(order: LicenseOrderRow): string {
  if (order.billing_method !== "einvoice") return "Sähköpostilasku"
  const parts = ["Verkkolasku (OVT)", order.einvoice_address, order.operator_code].filter(Boolean)
  return parts.join(" · ")
}

function selectedTab(value: string | undefined): AdminTab {
  return TABS.some((tab) => tab.id === value) ? (value as AdminTab) : "pending"
}

function AdminNav({ tab, counts }: { tab: AdminTab; counts: Record<AdminTab, number> }) {
  return (
    <nav aria-label="Ylläpidon osiot" className="xl:sticky xl:top-6">
      <ul className="flex gap-2 overflow-x-auto pb-1 xl:grid xl:gap-1 xl:overflow-visible xl:rounded-[1.4rem] xl:border xl:border-line xl:bg-card xl:p-2 xl:shadow-[0_24px_50px_-32px_rgba(31,61,52,0.55)]">
        {TABS.map((item) => {
          const active = item.id === tab
          return (
            <li key={item.id} className="shrink-0 xl:shrink">
              <Link
                href={`/admin?tab=${item.id}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap xl:rounded-xl xl:py-2.5 ${
                  active
                    ? "bg-forest text-white"
                    : "bg-card text-ink ring-1 ring-line hover:bg-paper xl:bg-transparent xl:ring-0"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`inline-flex min-w-6 justify-center rounded-full px-1.5 text-xs tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-paper text-muted"
                  }`}
                >
                  {formatCount(counts[item.id])}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function OrdersTable({
  orders,
  empty,
}: {
  orders: LicenseOrderRow[]
  empty: string
}) {
  return (
    <div className="panel overflow-hidden">
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">Yrityslisenssitilaukset</caption>
        <colgroup>
          <col />
          <col className="w-[7.25rem]" />
          <col className="w-[9.25rem]" />
          <col />
          <col className="w-[5.5rem]" />
          <col className="w-[9.5rem]" />
          <col className="w-[13.5rem]" />
        </colgroup>
        <thead className="bg-paper text-xs tracking-wide text-muted uppercase">
          <tr>
            <th className="px-4 py-3.5 font-medium">Yritys</th>
            <th className="px-4 py-3.5 font-medium">Y-tunnus</th>
            <th className="px-4 py-3.5 font-medium">Yhteyshenkilö</th>
            <th className="px-4 py-3.5 font-medium">Laskutus</th>
            <th className="px-4 py-3.5 font-medium">Viite</th>
            <th className="px-4 py-3.5 font-medium">Tila</th>
            <th className="px-4 py-3.5 font-medium">Toiminnot</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td className="px-4 py-6 text-muted" colSpan={7}>
                {empty}
              </td>
            </tr>
          ) : (
            orders.map((order) => (
              <tr key={order.id} className="border-t border-line align-top">
                <td className="px-4 py-3.5 font-medium break-words">{order.company_name}</td>
                <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{order.business_id}</td>
                <td className="px-4 py-3.5 break-words">
                  <span className="block">{order.contact_name ?? "—"}</span>
                  <span className="break-all text-muted">{order.contact_email}</span>
                </td>
                <td className="px-4 py-3.5 break-words">{billingDetails(order)}</td>
                <td className="px-4 py-3.5 break-words">{order.reference ?? "—"}</td>
                <td className="px-4 py-3.5">
                  <span className="block">{orderStatusLabel(order.status)}</span>
                  <span className="text-xs text-muted">{formatWhen(order.created_at)}</span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="grid justify-items-start gap-2">
                    <MarkInvoiceSentButton
                      orderId={order.id}
                      sent={order.status === "invoiced" || order.status === "activated"}
                    />
                    <ActivateLicenseButton orderId={order.id} />
                    <DeleteLicenseOrderButton orderId={order.id} companyName={order.company_name} />
                  </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
    </div>
  )
}

function UsersTable({ data }: { data: AdminDashboard }) {
  return (
    <div className="grid gap-3">
      <div className="panel overflow-hidden">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Käyttäjät ja tilaukset</caption>
          <colgroup>
            <col />
            <col />
            <col className="w-[9.5rem]" />
            <col className="w-[5.5rem]" />
            <col />
            <col className="w-[13.5rem]" />
          </colgroup>
          <thead className="bg-paper text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-4 py-3.5 font-medium">Nimi</th>
              <th className="px-4 py-3.5 font-medium">Sähköposti</th>
              <th className="px-4 py-3.5 font-medium">Tilauksen tila</th>
              <th className="px-4 py-3.5 font-medium">Kuitteja</th>
              <th className="px-4 py-3.5 font-medium">Stripe-asiakastunnus</th>
              <th className="px-4 py-3.5 font-medium">Toiminto</th>
            </tr>
          </thead>
          <tbody>
            {data.users.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-muted" colSpan={6}>
                  Ei käyttäjiä.
                </td>
              </tr>
            ) : (
              data.users.map((user) => (
                <tr key={user.id} className="border-t border-line align-top">
                  <td className="px-4 py-3.5 font-medium break-words">{user.full_name ?? "—"}</td>
                  <td className="px-4 py-3.5 break-all">{user.email ?? "—"}</td>
                  <td className="px-4 py-3.5">
                    <span className="block break-words">{subscriptionLabel(user.subscription_status, user.is_pro, user.plan)}</span>
                    <span className="text-xs break-all text-muted">{user.subscription_status}</span>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">{formatCount(user.receipts_used)}</td>
                  <td className="px-4 py-3.5 font-mono text-xs break-all">
                    {user.stripe_customer_id ?? "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <ActivateLicenseButton userId={user.id} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data.truncated ? (
        <p className="text-sm text-muted">Näytetään 5000 viimeisintä käyttäjää. Luvut yläpuolella ovat kokonaisia.</p>
      ) : null}
    </div>
  )
}

function AdminBoard({ data, tab }: { data: AdminDashboard; tab: AdminTab }) {
  const current = TABS.find((item) => item.id === tab) ?? TABS[0]
  const counts: Record<AdminTab, number> = {
    pending: data.licenseOrders.filter((order) => order.status === "pending").length,
    invoiced: data.licenseOrders.filter((order) => order.status === "invoiced").length,
    activated: data.licenseOrders.filter((order) => order.status === "activated").length,
    users: data.totalUsers,
  }
  const orders =
    tab === "users" ? [] : data.licenseOrders.filter((order) => order.status === tab)

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminNav tab={tab} counts={counts} />
      <div className="grid min-w-0 gap-6">
        <section className="grid gap-3 sm:grid-cols-3">
          <Stat label="Käyttäjiä yhteensä" value={formatCount(data.totalUsers)} />
          <Stat label="Maksavia asiakkaita" value={formatCount(data.proCustomers)} />
          <Stat label="Käsiteltyjä kuitteja yhteensä" value={formatCount(data.totalReceipts)} />
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">{current.label}</h2>
          {tab !== "users" && data.licenseOrdersUnavailable ? (
            <p role="alert" className="panel px-5 py-5 text-sm">
              Tilauksia ei saatu haettua. Aja supabase_schema.sql, jotta license_orders-taulu on olemassa.
            </p>
          ) : tab === "users" ? (
            <UsersTable data={data} />
          ) : (
            <OrdersTable orders={orders} empty={current.empty} />
          )}
        </section>
      </div>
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

async function AdminGate({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await connection()
  const params = await searchParams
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
          Yrityslisenssi aktivoidaan Pro-oikeudeksi yhdellä painalluksella.
        </p>
      </header>
      <div className="mt-8">
        <AdminBoard data={data} tab={selectedTab(params.tab)} />
      </div>
    </>
  )
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  return (
    <main className="mx-auto w-full max-w-[1400px] px-6 py-10 lg:px-10">
      <Suspense fallback={<AdminFallback />}>
        <AdminGate searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
