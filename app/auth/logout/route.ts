import { NextResponse } from "next/server"
import { configuredSiteUrl, isTrustedBrowserMutation, trustedOrigin } from "@/lib/billing"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const origin = trustedOrigin(request, configuredSiteUrl())
  if (!isTrustedBrowserMutation(request, configuredSiteUrl())) {
    return NextResponse.redirect(new URL("/", origin), { status: 303 })
  }

  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch {
    // Ohjataan ulos myös silloin, kun istunnon sulkeminen epäonnistuu.
  }

  return NextResponse.redirect(new URL("/", origin), { status: 303 })
}
