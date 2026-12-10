"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { siteOrigin } from "@/lib/auth-redirect"
import { createClient } from "@/lib/supabase/server"

const MISSING_ORIGIN_ERROR = "Could not determine this site's address."

// Supabase must send users back to *this app* after they confirm their email
// or approve Google sign-in. Derive it per request so Production, Previews and
// localhost each round-trip to themselves (each must be in Supabase Auth's
// Redirect URLs allow-list, or Supabase falls back to the Site URL).
const authCallbackUrl = async () => {
  const origin = siteOrigin(await headers())
  return origin ? `${origin}/auth/callback` : null
}

export const login = async (formData: FormData) => {
  const supabase = await createClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/", "layout")
  redirect("/")
}

export const signup = async (formData: FormData) => {
  const callbackUrl = await authCallbackUrl()
  if (!callbackUrl) return { error: MISSING_ORIGIN_ERROR }

  const supabase = await createClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const fullName = formData.get("fullName") as string

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: callbackUrl,
    },
  })

  if (error) {
    return { error: error.message }
  }

  return { success: "Check your email to continue sign in process" }
}

export const resendConfirmation = async (email: string) => {
  const callbackUrl = await authCallbackUrl()
  if (!callbackUrl) return { error: MISSING_ORIGIN_ERROR }

  const supabase = await createClient()

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: callbackUrl },
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export const signout = async () => {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}

export const signInWithGoogle = async () => {
  const callbackUrl = await authCallbackUrl()
  if (!callbackUrl) return { error: MISSING_ORIGIN_ERROR }

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl,
    },
  })

  if (error) {
    return { error: error.message }
  }

  if (data.url) {
    redirect(data.url)
  }
}
