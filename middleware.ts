import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { isAdminEmail } from "@/lib/auth-policy"
import { appOrigin } from "@/lib/billing"
import { isSupabaseConfigured } from "@/lib/supabase/env"

type PendingCookie = {
  name: string
  value: string
  options?: Parameters<NextResponse["cookies"]["set"]>[2]
}

function isSensitivePath(pathname: string): boolean {
  const path = pathname.toLowerCase()
  if (path.includes("..") || path.includes("\\") || path.includes("\0")) return true
  if (path === "/.git" || path.startsWith("/.git/") || path.startsWith("/.env")) return true
  if (path.includes("/.env") || path.endsWith(".pem") || path.endsWith(".sql")) return true
  return false
}

function siteOrigin(request: NextRequest): string {
  try {
    return appOrigin(process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_URL)
  } catch {
    return request.nextUrl.origin
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (isSensitivePath(path)) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
  }

  let response = NextResponse.next({ request })
  const pending: PendingCookie[] = []

  const applyCookies = (target: NextResponse) => {
    pending.forEach(({ name, value, options }) => {
      target.cookies.set(name, value, options)
    })
    return target
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const configured = isSupabaseConfigured(supabaseUrl, supabaseKey)

  if (!configured) {
    if (path.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/", siteOrigin(request)))
    }
    return response
  }

  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        pending.splice(0, pending.length, ...cookiesToSet)
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  let email: string | null = null
  try {
    const { data } = await supabase.auth.getUser()
    email = data.user?.email ?? null
  } catch {
    email = null
  }

  if (path.startsWith("/admin")) {
    response.headers.set("Cache-Control", "no-store")
    if (!isAdminEmail(email, process.env.ADMIN_EMAIL)) {
      const redirect = NextResponse.redirect(new URL("/", siteOrigin(request)))
      redirect.headers.set("Cache-Control", "no-store")
      return applyCookies(redirect)
    }
  }

  return response
}

export const config = {
  matcher: [
    "/((?!_next|favicon.ico|api/process-receipt|api/webhooks/stripe|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
