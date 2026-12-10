// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { createSupabaseMock, formDataOf } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { resendConfirmation, signInWithGoogle, signup } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))

const SITE = "https://journal-buddy-v2.vercel.app"

const useSupabase = () => {
  const supabase = createSupabaseMock({ user: null })
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

const useHeaders = (init: Record<string, string>) =>
  vi.mocked(headers).mockResolvedValue(new Headers(init) as never)

const newUser = {
  email: "ada@example.com",
  password: "secret123",
  fullName: "Ada Lovelace",
}

describe("signup", () => {
  beforeEach(() => {
    useHeaders({ origin: SITE })
  })

  it("sends the confirmation link back to this app, not to Supabase", async () => {
    const supabase = useSupabase()

    const result = await signup(formDataOf(newUser))

    expect(result).toEqual({
      success: "Check your email to continue sign in process",
    })
    expect(supabase.client.auth.signUp).toHaveBeenCalledWith({
      email: "ada@example.com",
      password: "secret123",
      options: {
        data: { full_name: "Ada Lovelace" },
        emailRedirectTo: `${SITE}/auth/callback`,
      },
    })
  })

  it("uses the preview deployment's own address", async () => {
    useHeaders({ origin: "https://journal-buddy-v2-git-x.vercel.app" })
    const supabase = useSupabase()

    await signup(formDataOf(newUser))

    expect(supabase.client.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          emailRedirectTo:
            "https://journal-buddy-v2-git-x.vercel.app/auth/callback",
        }),
      })
    )
  })

  it("returns Supabase's error", async () => {
    const supabase = useSupabase()
    supabase.client.auth.signUp.mockResolvedValueOnce({
      error: { message: "User already registered" },
    } as never)

    expect(await signup(formDataOf(newUser))).toEqual({
      error: "User already registered",
    })
  })

  it("refuses to sign up when the site address is unknown", async () => {
    useHeaders({})
    const supabase = useSupabase()

    expect(await signup(formDataOf(newUser))).toEqual({
      error: "Could not determine this site's address.",
    })
    expect(supabase.client.auth.signUp).not.toHaveBeenCalled()
  })
})

describe("signInWithGoogle", () => {
  it("returns to this app's callback and redirects to Google", async () => {
    useHeaders({ origin: SITE })
    const supabase = useSupabase()
    supabase.client.auth.signInWithOAuth.mockResolvedValueOnce({
      data: { url: "https://accounts.google.com/o/oauth2" },
      error: null,
    } as never)

    await signInWithGoogle()

    expect(supabase.client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${SITE}/auth/callback` },
    })
    expect(redirect).toHaveBeenCalledWith(
      "https://accounts.google.com/o/oauth2"
    )
  })
})

describe("resendConfirmation", () => {
  it("resends the signup email with this app's callback", async () => {
    useHeaders({ origin: SITE })
    const supabase = useSupabase()

    expect(await resendConfirmation("ada@example.com")).toEqual({
      success: true,
    })
    expect(supabase.client.auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "ada@example.com",
      options: { emailRedirectTo: `${SITE}/auth/callback` },
    })
  })

  it("returns Supabase's error, e.g. the resend rate limit", async () => {
    useHeaders({ origin: SITE })
    const supabase = useSupabase()
    supabase.client.auth.resend.mockResolvedValueOnce({
      data: {},
      error: { message: "Email rate limit exceeded" },
    } as never)

    expect(await resendConfirmation("ada@example.com")).toEqual({
      error: "Email rate limit exceeded",
    })
  })
})
