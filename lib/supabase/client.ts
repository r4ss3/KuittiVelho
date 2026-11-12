"use client"

import { createBrowserClient } from "@supabase/ssr"
import { isSupabaseConfigured } from "@/lib/supabase/env"

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || !isSupabaseConfigured(url, key)) {
    throw new Error("Supabase-asetukset puuttuvat")
  }
  return createBrowserClient(url, key)
}
