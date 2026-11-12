import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import { toSafeCount } from "@/lib/usage"

export type AdminUserRow = {
  id: string
  email: string | null
  full_name: string | null
  receipts_used: number
  is_pro: boolean
  stripe_customer_id: string | null
  subscription_status: string
  created_at: string
}

export type AdminDashboard = {
  totalUsers: number
  proCustomers: number
  totalReceipts: number
  users: AdminUserRow[]
  truncated: boolean
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null
}

export async function loadAdminDashboard(): Promise<AdminDashboard> {
  const admin = createAdminClient()

  const [usersCount, proCount, receiptTotal] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("is_pro", true),
    admin.rpc("admin_receipt_total"),
  ])

  if (usersCount.error || proCount.error || receiptTotal.error) {
    throw new Error("admin-query-failed")
  }

  const users: AdminUserRow[] = []
  const pageSize = 1000
  const maxRows = 5000

  for (let from = 0; from < maxRows; from += pageSize) {
    const { data, error } = await admin
      .from("profiles")
      .select(
        "id, email, full_name, receipts_used, is_pro, stripe_customer_id, subscription_status, created_at",
      )
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1)

    if (error) throw new Error("admin-query-failed")
    for (const row of data ?? []) {
      if (typeof row.id !== "string") continue
      users.push({
        id: row.id,
        email: asText(row.email),
        full_name: asText(row.full_name),
        receipts_used: toSafeCount(row.receipts_used),
        is_pro: row.is_pro === true,
        stripe_customer_id: asText(row.stripe_customer_id),
        subscription_status: asText(row.subscription_status) ?? "free",
        created_at: asText(row.created_at) ?? "",
      })
    }
    if (!data || data.length < pageSize) break
  }

  return {
    totalUsers: usersCount.count ?? 0,
    proCustomers: proCount.count ?? 0,
    totalReceipts: toSafeCount(receiptTotal.data),
    users,
    truncated: users.length >= maxRows,
  }
}
