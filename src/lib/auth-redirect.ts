// Helpers for the auth redirect round-trips (email confirmation, Google OAuth).
// Supabase sends users back to URLs we build here, so they must point at this
// app — never at Supabase, and never at another site via a crafted `next`.

const PLACEHOLDER_ORIGIN = "http://journal-buddy.invalid"

/**
 * Returns `next` as a same-site path (`/entries?x=1`), or `/` when it is
 * missing or would leave the site (`//evil.com`, `/\evil.com`,
 * `https://evil.com`, `@evil.com`…). Parsing with `URL` normalises the tricks
 * browsers also normalise (tabs, backslashes), so what we check is what the
 * browser would follow.
 */
export const safeNextPath = (next: string | null | undefined): string => {
  if (!next?.startsWith("/")) return "/"
  try {
    const url = new URL(next, PLACEHOLDER_ORIGIN)
    if (url.origin !== PLACEHOLDER_ORIGIN) return "/"
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/"
  }
}

const isLocalHost = (host: string) =>
  /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)

/**
 * The public origin (`https://journal-buddy-v2.vercel.app`) the browser used
 * to reach us, from request headers. Server actions are POSTs, which always
 * carry `Origin`; otherwise fall back to the proxy's forwarded host.
 */
export const siteOrigin = (headers: Headers): string | null => {
  const origin = headers.get("origin")
  if (origin && origin !== "null") return origin

  const host = headers.get("x-forwarded-host") ?? headers.get("host")
  if (!host) return null
  const proto =
    headers.get("x-forwarded-proto") ?? (isLocalHost(host) ? "http" : "https")
  return `${proto}://${host}`
}

/**
 * Where a route handler should send the browser after an auth step. Behind
 * Vercel's proxy `request.url` can carry the internal host, so prefer
 * `x-forwarded-host` outside development.
 */
export const authRedirectUrl = (request: Request, path: string): string => {
  const { origin } = new URL(request.url)
  const forwardedHost = request.headers.get("x-forwarded-host")
  const base =
    process.env.NODE_ENV !== "development" && forwardedHost
      ? `https://${forwardedHost}`
      : origin
  return `${base}${path}`
}

export const AUTH_ERROR_PATH = "/auth/auth-code-error"
