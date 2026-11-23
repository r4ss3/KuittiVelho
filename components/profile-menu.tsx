"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { SITE_NAV } from "@/components/site-nav"

export function ProfileMenu({
  label,
  badge,
}: {
  label: string
  badge: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer)
    }
  }, [open])

  function close() {
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 max-w-[42vw] items-center gap-2 rounded-lg border border-white/15 bg-white/10 py-1.5 pr-2 pl-3 text-sm hover:bg-white/15 md:max-w-[18rem] md:min-h-0"
      >
        <span className="truncate font-medium" title={label}>
          {label}
        </span>
        <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[0.7rem] tracking-wide">
          {badge}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-card text-ink shadow-[0_24px_50px_-28px_rgba(8,20,16,0.7)]"
        >
          <Link role="menuitem" href="/" onClick={close} className="flex min-h-11 items-center px-4 py-3 text-sm hover:bg-paper">
            Etusivu & Esittely
          </Link>
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              role="menuitem"
              href={item.href}
              onClick={close}
              className="flex min-h-11 items-center px-4 py-3 text-sm hover:bg-paper md:hidden"
            >
              {item.label}
            </Link>
          ))}
          <Link
            role="menuitem"
            href="/tyopoyta"
            onClick={close}
            className="flex min-h-11 items-center px-4 py-3 text-sm hover:bg-paper"
          >
            Työpöytä (Käsittele kuitit)
          </Link>
          <Link
            role="menuitem"
            href="/profiili"
            onClick={close}
            className="flex min-h-11 items-center px-4 py-3 text-sm hover:bg-paper"
          >
            Profiili & Asetukset
          </Link>
          <div className="border-t border-line" />
          <form action="/auth/logout" method="post">
            <button
              type="submit"
              role="menuitem"
              className="flex min-h-11 w-full items-center px-4 py-3 text-left text-sm hover:bg-paper"
            >
              Kirjaudu ulos
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}
