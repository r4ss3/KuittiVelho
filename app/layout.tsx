import type { Metadata } from "next"
import { Fraunces, Outfit } from "next/font/google"
import { Suspense } from "react"
import { CookieNotice } from "@/components/cookie-notice"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader, HeaderFallback } from "@/components/site-header"
import "./globals.css"

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
  display: "swap",
})

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "KuittiVelho",
    template: "%s · KuittiVelho",
  },
  description: "Nimeä suomalaiset kuitit ja laskut kirjanpitoon sekunneissa.",
  icons: { icon: "/icon.svg" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fi" className={`${outfit.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full overflow-x-hidden font-sans text-ink antialiased">
        <a className="skip-link" href="#sisalto">
          Siirry sisältöön
        </a>
        <Suspense fallback={<HeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <div id="sisalto">{children}</div>
        <SiteFooter />
        <CookieNotice />
      </body>
    </html>
  )
}
