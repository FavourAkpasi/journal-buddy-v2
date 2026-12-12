import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const PUBLIC_PATH_PREFIXES = ["/login", "/auth"]

const isPublicPath = (pathname: string) =>
  PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))

/**
 * Runs on every request (see `proxy.ts`): refreshes the Supabase session
 * cookie and sends signed-out requests to `/login`.
 */
export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        // `headers` are cache headers (`Cache-Control: private, no-store`…)
        // that keep a CDN from caching a response that sets auth cookies.
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          )
        },
      },
    }
  )

  // IMPORTANT: no logic between createServerClient and getClaims(). getClaims
  // refreshes an expiring session (writing the new cookies above) and then
  // verifies the token — locally against the JWKS with asymmetric signing
  // keys, so this no longer calls Supabase Auth on every request.
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)

  if (!isSignedIn && !isPublicPath(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  // Return this exact response: it carries any refreshed session cookies.
  return supabaseResponse
}
