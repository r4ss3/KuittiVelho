export function isSupabaseConfigured(
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
): boolean {
  if (!url || !key) return false
  if (key.startsWith("replace-with") || key.length < 20) return false
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:") return false
    if (parsed.hostname === "your-project.supabase.co") return false
  } catch {
    return false
  }
  return true
}
