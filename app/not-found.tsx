import Link from "next/link"

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="font-serif text-4xl">Sivua ei löydy</h1>
      <p className="mt-3 text-muted">Pyydetty osoite ei ole käytössä.</p>
      <Link href="/" className="mt-6 inline-flex text-forest underline-offset-4 hover:underline">
        Palaa etusivulle
      </Link>
    </main>
  )
}
