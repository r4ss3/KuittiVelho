import "server-only"

import { cookies } from "next/headers"
import { cache } from "react"
import { isGoogleOnlyAccount } from "@/lib/profile-details"
import { isSupabaseConfigured } from "@/lib/supabase/env"
import { createClient } from "@/lib/supabase/server"
import { toSafeCount } from "@/lib/usage"

export type SessionUser = {
  id: string
  email: string | null
  googleOnly: boolean
}

export type ViewerProfile = {
  id: string
  email: string | null
  full_name: string | null
  company_name: string | null
  business_id: string | null
  receipts_used: number
  is_pro: boolean
  plan: string
  created_at: string
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Eväste luetaan aina, jotta istuntoa ei päätellä rakennushetkellä.
  await cookies()
  if (!isSupabaseConfigured()) return null
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return null
    return {
      id: data.user.id,
      email: data.user.email ?? null,
      googleOnly: isGoogleOnlyAccount(data.user),
    }
  } catch {
    return null
  }
})

export const getOwnProfile = cache(async (userId: string): Promise<ViewerProfile | null> => {
  try {
    const supabase = await createClient()
    const columns = "id, email, full_name, receipts_used, is_pro, plan, created_at"
    const withCompany = `${columns}, company_name, business_id`
    let { data, error } = await supabase.from("profiles").select(withCompany).eq("id", userId).maybeSingle()
    if (error) {
      const retry = await supabase.from("profiles").select(columns).eq("id", userId).maybeSingle()
      data = retry.data ? { ...retry.data, company_name: null, business_id: null } : null
      error = retry.error
    }

    if (error || !data || typeof data.id !== "string") return null

    return {
      id: data.id,
      email: typeof data.email === "string" ? data.email : null,
      full_name: typeof data.full_name === "string" ? data.full_name : null,
      company_name: typeof data.company_name === "string" ? data.company_name : null,
      business_id: typeof data.business_id === "string" ? data.business_id : null,
      receipts_used: toSafeCount(data.receipts_used),
      is_pro: data.is_pro === true,
      plan: typeof data.plan === "string" ? data.plan : "trial",
      created_at: typeof data.created_at === "string" ? data.created_at : "",
    }
  } catch {
    return null
  }
})
