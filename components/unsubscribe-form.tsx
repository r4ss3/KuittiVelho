"use client"

import { useState, type FormEvent } from "react"

export function UnsubscribeForm() {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError(null)
    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      if (!response.ok) {
        setError("Peruutus ei juuri nyt onnistunut. Yritä hetken kuluttua tai kirjoita kuittivelho@gmail.com.")
        return
      }
      setDone(true)
    } catch {
      setError("Peruutus ei juuri nyt onnistunut. Yritä hetken kuluttua.")
    } finally {
      setPending(false)
    }
  }

  if (done) {
    return (
      <p role="status" className="panel mt-8 px-6 py-5 text-sm leading-6">
        Pyyntö on vastaanotettu. Uutiskirje tähän osoitteeseen on peruttu, jos tilaus oli voimassa.
      </p>
    )
  }

  return (
    <form onSubmit={submit} className="panel mt-8 grid gap-4 p-6">
      <label className="grid gap-1 text-sm font-medium">
        Sähköpostiosoite
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-11 rounded-xl border border-line bg-white px-3 font-normal"
        />
      </label>
      {error ? (
        <p role="alert" className="rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="h-11 rounded-full bg-forest font-semibold text-white hover:bg-forest-deep disabled:opacity-60"
      >
        {pending ? "Lähetetään…" : "Peru uutiskirje"}
      </button>
    </form>
  )
}
