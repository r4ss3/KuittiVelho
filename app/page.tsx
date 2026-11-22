import { Suspense } from "react"
import { connection } from "next/server"
import { PublicHome } from "@/components/public-home"
import { getSessionUser } from "@/lib/session"

export const metadata = {
  description:
    "Pudota PDF-laskut tai paperikuitit selaimeen. KuittiVelho tarkistaa ALV-erittelyn, nimeää tositteet ja kokoaa ZIP-paketin.",
}

async function HomeSession() {
  await connection()
  const user = await getSessionUser()
  return <PublicHome signedIn={Boolean(user)} />
}

export default function HomePage() {
  return (
    <Suspense fallback={<PublicHome />}>
      <HomeSession />
    </Suspense>
  )
}
