import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google"
import { Suspense } from "react"
import { CookieNotice } from "@/components/cookie-notice"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader, HeaderFallback } from "@/components/site-header"
import "./globals.css"

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  variable: "--font-jakarta",
  display: "swap",
})

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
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
      <html lang="fi" className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable} h-full`}>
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
