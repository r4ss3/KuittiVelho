import type { ReactNode } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { Receipt } from "lucide-react"
import { MobileSectionMenu } from "@/components/mobile-section-menu"
import { ProfileMenu } from "@/components/profile-menu"
import { SITE_NAV } from "@/components/site-nav"
import { describeAccess } from "@/lib/plans"
import { getOwnProfile, getSessionUser } from "@/lib/session"

function HeaderFrame({ actions }: { actions: ReactNode }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-forest text-paper">
      <div className="mx-auto flex min-h-16 max-w-6xl min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:gap-x-4">
        <Link href="/" className="mr-auto flex min-w-0 items-center gap-2 font-serif text-xl font-semibold tracking-tight md:mr-0">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
            <Receipt className="size-4" aria-hidden="true" />
          </span>
          KuittiVelho
        </Link>
        <nav
          aria-label="Sivusto"
          className="order-last hidden w-full min-w-0 items-center justify-between gap-2 text-[0.8rem] md:order-none md:flex md:flex-1 md:justify-center md:gap-5 md:text-sm"
        >
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center py-2 text-center text-paper/80 hover:text-white md:min-h-0 md:py-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-0 shrink items-center gap-3">{actions}</div>
      </div>
    </header>
  )
}

function GuestActions() {
  return (
    <>
      <MobileSectionMenu />
      <Link
        href="/login"
        className="hidden h-11 items-center rounded-lg bg-paper px-4 text-sm font-semibold whitespace-nowrap text-forest hover:bg-white md:inline-flex"
      >
        Kokeile 7 pv maksutta
      </Link>
    </>
  )
}

export function HeaderFallback() {
  return (
    <HeaderFrame actions={<GuestActions />} />
  )
}

export async function SiteHeader() {
  await connection()
  const user = await getSessionUser()
  const profile = user ? await getOwnProfile(user.id) : null
  const label = profile?.full_name?.trim() || user?.email || null
  const access = profile
    ? describeAccess({
        plan: profile.plan,
        isPro: profile.is_pro,
        receiptsUsed: profile.receipts_used,
        createdAt: profile.created_at,
      })
    : null

  return (
    <HeaderFrame
      actions={
        user && label && access ? (
          <ProfileMenu label={label} badge={access.badge} />
        ) : (
          <GuestActions />
        )
      }
    />
  )
}
