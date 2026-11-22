import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import { toSafeCount } from "@/lib/usage"

export type AdminUserRow = {
  id: string
  email: string | null
  full_name: string | null
  receipts_used: number
  is_pro: boolean
  plan: string
  stripe_customer_id: string | null
  subscription_status: string
  created_at: string
}

export type LicenseOrderRow = {
  id: string
  company_name: string
  business_id: string
  contact_name: string | null
  contact_email: string
  billing_method: "email" | "einvoice"
  einvoice_address: string | null
  operator_code: string | null
  reference: string | null
  status: "pending" | "invoiced" | "activated"
  created_at: string
  profile_id: string | null
}

export type AdminDashboard = {
  totalUsers: number
  proCustomers: number
  totalReceipts: number
  users: AdminUserRow[]
  truncated: boolean
  licenseOrders: LicenseOrderRow[]
  licenseOrdersUnavailable: boolean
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
        "id, email, full_name, receipts_used, is_pro, plan, stripe_customer_id, subscription_status, created_at",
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
        plan: asText(row.plan) ?? "trial",
        stripe_customer_id: asText(row.stripe_customer_id),
        subscription_status: asText(row.subscription_status) ?? "free",
        created_at: asText(row.created_at) ?? "",
      })
    }
    if (!data || data.length < pageSize) break
  }

  const ordersResult = await admin
    .from("license_orders")
    .select(
      "id, company_name, business_id, contact_name, contact_email, billing_method, einvoice_address, operator_code, reference, status, created_at, profile_id",
    )
    .order("created_at", { ascending: false })
    .limit(200)

  const licenseOrders: LicenseOrderRow[] = []
  if (!ordersResult.error) {
    for (const row of ordersResult.data ?? []) {
      if (typeof row.id !== "string") continue
      const company = asText(row.company_name)
      const businessId = asText(row.business_id)
      const email = asText(row.contact_email)
      if (!company || !businessId || !email) continue
      const status =
        row.status === "activated" || row.status === "invoiced" || row.status === "pending"
          ? row.status
          : "pending"
      licenseOrders.push({
        id: row.id,
        company_name: company,
        business_id: businessId,
        contact_name: asText(row.contact_name),
        contact_email: email,
        billing_method: row.billing_method === "einvoice" ? "einvoice" : "email",
        einvoice_address: asText(row.einvoice_address),
        operator_code: asText(row.operator_code),
        reference: asText(row.reference),
        status,
        created_at: asText(row.created_at) ?? "",
        profile_id: asText(row.profile_id),
      })
    }
  }

  return {
    totalUsers: usersCount.count ?? 0,
    proCustomers: proCount.count ?? 0,
    totalReceipts: toSafeCount(receiptTotal.data),
    users,
    truncated: users.length >= maxRows,
    licenseOrders,
    licenseOrdersUnavailable: Boolean(ordersResult.error),
  }
}
