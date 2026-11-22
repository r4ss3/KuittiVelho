"use client"

import { useActionState } from "react"
import {
  activateLicenseOrder,
  activateLicenseUser,
  deleteLicenseOrder,
  markLicenseOrderInvoiced,
  type ActivateState,
} from "@/app/admin/actions"

const initial: ActivateState = { error: null, ok: false }

export function ActivateLicenseButton({
  userId,
  orderId,
}: {
  userId?: string
  orderId?: string
}) {
  const action = orderId ? activateLicenseOrder : activateLicenseUser
  const [state, formAction, pending] = useActionState(action, initial)

  return (
    <form action={formAction} className="grid justify-items-start gap-1">
      {userId ? <input type="hidden" name="userId" value={userId} /> : null}
      {orderId ? <input type="hidden" name="orderId" value={orderId} /> : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-9 items-center justify-center rounded-full bg-forest px-3 text-xs font-semibold whitespace-nowrap text-white hover:bg-forest-deep disabled:opacity-60"
      >
        {pending ? "Aktivoidaan…" : state.ok ? "Aktivoitu" : "Aktivoi Yrityslisenssi (Pro)"}
      </button>
      {state.error ? (
        <span role="alert" className="max-w-56 text-xs leading-5 text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}

export function MarkInvoiceSentButton({ orderId, sent }: { orderId: string; sent: boolean }) {
  const [state, formAction, pending] = useActionState(markLicenseOrderInvoiced, initial)
  const done = sent || state.ok

  return (
    <form action={formAction} className="grid justify-items-start gap-1">
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending || done}
        className="inline-flex h-9 items-center justify-center rounded-full border border-forest bg-white px-3 text-xs font-semibold whitespace-nowrap text-forest hover:bg-paper disabled:opacity-60"
      >
        {done ? "Lasku lähetetty" : pending ? "Tallennetaan…" : "Merkitse lasku lähetetyksi"}
      </button>
      {state.error ? (
        <span role="alert" className="max-w-56 text-xs leading-5 text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}

export function DeleteLicenseOrderButton({
  orderId,
  companyName,
}: {
  orderId: string
  companyName: string
}) {
  const [state, formAction, pending] = useActionState(deleteLicenseOrder, initial)

  return (
    <form
      action={formAction}
      className="grid justify-items-start gap-1"
      onSubmit={(event) => {
        const confirmed = window.confirm(`Poistetaanko tilaus yritykseltä ${companyName}? Tätä ei voi perua.`)
        if (!confirmed) event.preventDefault()
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-9 items-center justify-center px-1 text-xs font-medium whitespace-nowrap text-muted underline-offset-2 hover:text-danger hover:underline disabled:opacity-60"
      >
        {pending ? "Poistetaan…" : "Poista"}
      </button>
      {state.error ? (
        <span role="alert" className="max-w-56 text-xs leading-5 text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
