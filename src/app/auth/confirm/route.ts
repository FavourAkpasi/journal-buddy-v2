import { type EmailOtpType } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

import {
  AUTH_ERROR_PATH,
  authRedirectUrl,
  safeNextPath,
} from "@/lib/auth-redirect"
import { createClient } from "@/lib/supabase/server"

const EMAIL_OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]

const isEmailOtpType = (value: string | null): value is EmailOtpType =>
  EMAIL_OTP_TYPES.includes(value as EmailOtpType)

// Token-hash confirmation (Supabase's recommended flow for server-side auth).
// Used when the "Confirm signup" email template links to
// `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
// Unlike /auth/callback it needs no cookie from the signup browser, so the link
// works on any device.
export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type")
  // Validated to a same-site path, so it can't redirect off the app.
  const safeNext = safeNextPath(searchParams.get("next"))

  if (tokenHash && isEmailOtpType(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
    if (!error) {
      return NextResponse.redirect(authRedirectUrl(request, safeNext))
    }
  }

  return NextResponse.redirect(authRedirectUrl(request, AUTH_ERROR_PATH))
}
