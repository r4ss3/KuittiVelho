"use server"

import { revalidatePath } from "next/cache"
import { isAdminEmail } from "@/lib/auth-policy"
import { isUuid } from "@/lib/billing"
import { takeToken } from "@/lib/rate-limit"
import { getSessionUser } from "@/lib/session"
import { createAdminClient } from "@/lib/supabase/admin"

export type ActivateState = { error: string | null; ok: boolean }

const proPatch = {
  plan: "pro",
  is_pro: true,
  subscription_status: "active",
}

async function requireAdmin(): Promise<boolean> {
  const user = await getSessionUser()
  return isAdminEmail(user?.email, process.env.ADMIN_EMAIL)
}

async function guardAdmin(): Promise<string | null> {
  if (!(await requireAdmin())) return "Ei oikeutta."
  const user = await getSessionUser()
  if (!takeToken(`admin:${user?.id ?? "unknown"}`, 40, 60_000)) {
    return "Liian monta yritystä. Odota hetki ja yritä uudelleen."
  }
  return null
}

function ilikeExact(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

async function hasConfirmedEmail(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  expectedEmail?: string,
): Promise<boolean> {
  const result = await admin.auth.admin.getUserById(userId)
  const account = result.data.user
  if (result.error || !account?.email_confirmed_at) return false
  if (!expectedEmail) return true
  return account.email?.trim().toLowerCase() === expectedEmail
}

export async function activateLicenseUser(
  _previous: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  const denied = await guardAdmin()
  if (denied) return { error: denied, ok: false }
  const userId = formData.get("userId")
  if (typeof userId !== "string" || !isUuid(userId)) {
    return { error: "Käyttäjää ei löytynyt.", ok: false }
  }

  try {
    const admin = createAdminClient()
    if (!(await hasConfirmedEmail(admin, userId))) {
      return {
        error: "Tilin sähköpostia ei ole vahvistettu. Pyydä käyttäjää syöttämään vahvistuskoodi ensin.",
        ok: false,
      }
    }
    const { data, error } = await admin.from("profiles").update(proPatch).eq("id", userId).select("id")
    if (error || !data?.length) return { error: "Aktivointi epäonnistui.", ok: false }
  } catch {
    return { error: "Aktivointi epäonnistui.", ok: false }
  }

  revalidatePath("/admin")
  return { error: null, ok: true }
}

export async function activateLicenseOrder(
  _previous: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  const denied = await guardAdmin()
  if (denied) return { error: denied, ok: false }
  const orderId = formData.get("orderId")
  if (typeof orderId !== "string" || !isUuid(orderId)) {
    return { error: "Tilausta ei löytynyt.", ok: false }
  }

  try {
    const admin = createAdminClient()
    const order = await admin
      .from("license_orders")
      .select("id, contact_email")
      .eq("id", orderId)
      .maybeSingle()
    if (order.error || !order.data || typeof order.data.contact_email !== "string") {
      return { error: "Tilausta ei löytynyt.", ok: false }
    }

    const email = order.data.contact_email.trim().toLowerCase()
    const profiles = await admin
      .from("profiles")
      .select("id, email")
      .ilike("email", ilikeExact(email))
      .limit(5)
    if (profiles.error) return { error: "Aktivointi epäonnistui.", ok: false }

    const matches = (profiles.data ?? []).filter(
      (row) => typeof row.email === "string" && row.email.trim().toLowerCase() === email,
    )
    if (matches.length === 0) {
      return {
        error: "Tällä sähköpostilla ei ole vielä tiliä. Pyydä yhteyshenkilöä rekisteröitymään ensin.",
        ok: false,
      }
    }
    if (matches.length > 1 || typeof matches[0]?.id !== "string") {
      return { error: "Sähköposti vastaa useaa tiliä. Aktivoi käyttäjäriviltä.", ok: false }
    }

    const profileId = matches[0].id
    if (!(await hasConfirmedEmail(admin, profileId, email))) {
      return {
        error: "Tilin sähköpostia ei ole vahvistettu. Pyydä yhteyshenkilöä syöttämään vahvistuskoodi ensin.",
        ok: false,
      }
    }
    const updated = await admin.from("profiles").update(proPatch).eq("id", profileId)
    if (updated.error) return { error: "Aktivointi epäonnistui.", ok: false }

    const marked = await admin
      .from("license_orders")
      .update({
        status: "activated",
        activated_at: new Date().toISOString(),
        profile_id: profileId,
      })
      .eq("id", orderId)
    if (marked.error) {
      return {
        error: "Käyttöoikeus päivitettiin, mutta tilauksen tila ei tallentunut. Yritä uudelleen.",
        ok: false,
      }
    }
  } catch {
    return { error: "Aktivointi epäonnistui.", ok: false }
  }

  revalidatePath("/admin")
  return { error: null, ok: true }
}

export async function markLicenseOrderInvoiced(
  _previous: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  const denied = await guardAdmin()
  if (denied) return { error: denied, ok: false }
  const orderId = formData.get("orderId")
  if (typeof orderId !== "string" || !isUuid(orderId)) {
    return { error: "Tilausta ei löytynyt.", ok: false }
  }

  try {
    const admin = createAdminClient()
    const current = await admin.from("license_orders").select("status").eq("id", orderId).maybeSingle()
    if (current.error || !current.data) return { error: "Tilausta ei löytynyt.", ok: false }
    if (current.data.status === "activated" || current.data.status === "invoiced") {
      revalidatePath("/admin")
      return { error: null, ok: true }
    }

    const marked = await admin
      .from("license_orders")
      .update({ status: "invoiced" })
      .eq("id", orderId)
      .eq("status", "pending")
      .select("id")
    if (marked.error || !marked.data?.length) return { error: "Laskun merkintä epäonnistui.", ok: false }
  } catch {
    return { error: "Laskun merkintä epäonnistui.", ok: false }
  }

  revalidatePath("/admin")
  return { error: null, ok: true }
}

export async function deleteLicenseOrder(
  _previous: ActivateState,
  formData: FormData,
): Promise<ActivateState> {
  const denied = await guardAdmin()
  if (denied) return { error: denied, ok: false }
  const orderId = formData.get("orderId")
  if (typeof orderId !== "string" || !isUuid(orderId)) {
    return { error: "Tilausta ei löytynyt.", ok: false }
  }

  try {
    const admin = createAdminClient()
    const removed = await admin.from("license_orders").delete().eq("id", orderId).select("id")
    if (removed.error || !removed.data?.length) return { error: "Poisto epäonnistui.", ok: false }
  } catch {
    return { error: "Poisto epäonnistui.", ok: false }
  }

  revalidatePath("/admin")
  return { error: null, ok: true }
}
