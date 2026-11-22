"use client"

import { Children, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react"

export function MobileSnapRow({
  label,
  as: Tag = "div",
  className,
  children,
}: {
  label: string
  as?: "div" | "ol"
  className: string
  children: ReactNode
}) {
  const scrollerRef = useRef<HTMLElement>(null)
  const count = Children.count(children)
  const [active, setActive] = useState(0)
  const baseId = useId()

  useEffect(() => {
    const node = scrollerRef.current
    if (!node) return

    const update = () => {
      const cards = [...node.children] as HTMLElement[]
      if (cards.length === 0) return
      const mid = node.scrollLeft + node.clientWidth / 2
      let best = 0
      let bestDist = Number.POSITIVE_INFINITY
      cards.forEach((card, index) => {
        const center = card.offsetLeft + card.offsetWidth / 2
        const distance = Math.abs(center - mid)
        if (distance < bestDist) {
          best = index
          bestDist = distance
        }
      })
      setActive(best)
    }

    update()
    node.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      node.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [count])

  function scrollToIndex(index: number) {
    const node = scrollerRef.current
    const card = node?.children.item(index)
    if (!node || !(card instanceof HTMLElement)) return
    const left = card.offsetLeft - (node.clientWidth - card.offsetWidth) / 2
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    node.scrollTo({ left, behavior: reduce ? "auto" : "smooth" })
  }

  return (
    <div>
      {Tag === "ol" ? (
        <ol ref={scrollerRef as RefObject<HTMLOListElement>} className={className}>
          {children}
        </ol>
      ) : (
        <div ref={scrollerRef as RefObject<HTMLDivElement>} className={className}>
          {children}
        </div>
      )}
      <div className="mt-1 flex justify-center md:hidden" role="tablist" aria-label={label}>
        {Array.from({ length: count }, (_, index) => (
          <button
            key={index}
            id={`${baseId}-${index}`}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={`${label} ${index + 1} / ${count}`}
            onClick={() => scrollToIndex(index)}
            className="flex size-11 items-center justify-center"
          >
            <span
              className={`size-2 rounded-full ${index === active ? "bg-forest" : "bg-forest/25"}`}
            />
          </button>
        ))}
      </div>
    </div>
  )
}
