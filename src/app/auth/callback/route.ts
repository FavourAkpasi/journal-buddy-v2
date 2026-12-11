import { NextResponse } from "next/server"

import {
  AUTH_ERROR_PATH,
  authRedirectUrl,
  safeNextPath,
} from "@/lib/auth-redirect"
import { createClient } from "@/lib/supabase/server"

// PKCE code exchange: Google OAuth, and email confirmation links that use
// Supabase's default `{{ .ConfirmationURL }}` template. The code verifier lives
// in a cookie, so this only succeeds in the browser that started the flow —
// links opened elsewhere land on the error page (the email is still confirmed).
export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get("code")
  // Validated to a same-site path, so it can't redirect off the app.
  const safeNext = safeNextPath(searchParams.get("next"))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(authRedirectUrl(request, safeNext))
    }
  }

  return NextResponse.redirect(authRedirectUrl(request, AUTH_ERROR_PATH))
}
