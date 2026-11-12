import Link from "next/link"
import { Receipt } from "lucide-react"
import { isAdminEmail } from "@/lib/auth-policy"
import { getOwnProfile, getSessionUser } from "@/lib/session"
import { membershipLabel } from "@/lib/usage"

export function HeaderFallback() {
  return (
    <header className="border-b border-white/10 bg-forest text-paper">
      <div className="mx-auto flex h-16 max-w-5xl items-center px-4">
        <span className="font-serif text-xl">KuittiVelho</span>
      </div>
    </header>
  )
}

export async function SiteHeader() {
  const user = await getSessionUser()
  const profile = user ? await getOwnProfile(user.id) : null
  const isAdmin = isAdminEmail(user?.email, process.env.ADMIN_EMAIL)
  const label = profile?.full_name?.trim() || user?.email || null
  const isPro = profile?.is_pro === true

  return (
    <header className="border-b border-white/10 bg-forest text-paper">
      <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
            <Receipt className="size-4" aria-hidden="true" />
          </span>
          KuittiVelho
        </Link>
        {user && label ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="max-w-48 truncate font-medium" title={label}>
              {label}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs tracking-wide">
              {membershipLabel(isPro)}
            </span>
            {isAdmin ? (
              <Link
                href="/admin"
                className="rounded-full px-2.5 py-1 text-paper underline-offset-4 hover:underline"
              >
                Ylläpito
              </Link>
            ) : null}
            <form action="/auth/logout" method="post">
              <button
                type="submit"
                className="rounded-full border border-white/20 px-3 py-1 hover:bg-white/10"
              >
                Kirjaudu ulos
              </button>
            </form>
          </div>
        ) : (
          <Link href="/login" className="text-sm underline-offset-4 hover:underline">
            Kirjaudu sisään
          </Link>
        )}
      </div>
    </header>
  )
}
