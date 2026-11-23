"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import { SITE_NAV } from "@/components/site-nav"

const itemClass = "flex min-h-11 items-center px-4 py-3 text-sm hover:bg-paper"

export function MobileSectionMenu() {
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
    <div ref={rootRef} className="relative md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        aria-label={open ? "Sulje valikko" : "Avaa valikko"}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex size-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-paper hover:bg-white/15"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-card text-ink shadow-[0_24px_50px_-28px_rgba(8,20,16,0.7)]"
        >
          {SITE_NAV.map((item) => (
            <Link key={item.href} role="menuitem" href={item.href} onClick={close} className={itemClass}>
              {item.label}
            </Link>
          ))}
          <div className="border-t border-line" />
          <Link role="menuitem" href="/login" onClick={close} className={itemClass}>
            Kokeile 7 pv maksutta
          </Link>
        </div>
      ) : null}
    </div>
  )
}
