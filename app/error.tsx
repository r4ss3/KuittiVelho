"use client"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="font-serif text-4xl">Jokin meni pieleen</h1>
      <p className="mt-3 text-muted">Pyyntöä ei voitu viimeistellä. Yritä uudelleen.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 h-11 rounded-xl bg-forest px-4 font-semibold text-white"
      >
        Yritä uudelleen
      </button>
    </main>
  )
}
