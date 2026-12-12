import { cache } from "react"

import { createClient } from "@/lib/supabase/server"

/** The signed-in user, as the verified access token describes them. */
export type AuthUser = {
  id: string
  email: string | undefined
  user_metadata: {
    full_name?: string
    avatar_url?: string
    [key: string]: unknown
  }
}

/**
 * The signed-in user, or `null`. Use this instead of `supabase.auth.getUser()`
 * in server code.
 *
 * `getClaims()` verifies the access token's signature and expiry. With the
 * project's asymmetric JWT signing keys that happens locally against the cached
 * JWKS — no request to Supabase Auth — where `getUser()` always made one. (On
 * a legacy symmetric secret it falls back to the same request as `getUser()`.)
 * It trusts the token until it expires, which is the same check the database
 * applies to every query under RLS.
 *
 * Wrapped in React's `cache`, so a layout and its page share one check per
 * request. Outside a render (actions, route handlers) it runs every call.
 *
 * The token's `user_metadata` is a snapshot from when it was issued: anything
 * that changes it (`auth.updateUser`) must refresh the session afterwards.
 */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data) return null

  const { claims } = data
  return {
    id: claims.sub,
    email: claims.email,
    user_metadata: (claims.user_metadata as AuthUser["user_metadata"]) ?? {},
  }
})
