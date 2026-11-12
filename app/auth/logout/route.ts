import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isTrustedBrowserMutation } from "@/lib/billing"

export async function POST(request: Request) {
  if (!isTrustedBrowserMutation(request, process.env.NEXT_PUBLIC_URL)) {
    return NextResponse.redirect(new URL("/login", request.url), { status: 303 })
  }

  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch {
    // Ohjataan ulos myös silloin, kun istunnon sulkeminen epäonnistuu.
  }

  return NextResponse.redirect(new URL("/login", request.url), { status: 303 })
}
