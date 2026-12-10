// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { GET } from "../route"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))

const useSupabase = () => {
  const supabase = createSupabaseMock()
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

const callback = (query: string) =>
  GET(new Request(`http://localhost:3000/auth/callback${query}`))

describe("GET /auth/callback", () => {
  it("exchanges the code and redirects to next", async () => {
    const supabase = useSupabase()

    const response = await callback("?code=abc&next=/entries")

    expect(supabase.client.auth.exchangeCodeForSession).toHaveBeenCalledWith(
      "abc"
    )
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/entries"
    )
  })

  it("redirects home when next is missing", async () => {
    useSupabase()

    const response = await callback("?code=abc")

    expect(response.headers.get("location")).toBe("http://localhost:3000/")
  })

  it("never redirects off-site through next", async () => {
    useSupabase()

    const response = await callback("?code=abc&next=//evil.com")

    expect(response.headers.get("location")).toBe("http://localhost:3000/")
  })

  it("sends a failed exchange to the error page", async () => {
    const supabase = useSupabase()
    supabase.client.auth.exchangeCodeForSession.mockResolvedValueOnce({
      error: new Error("code verifier missing"),
    } as never)

    const response = await callback("?code=abc")

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth/auth-code-error"
    )
  })

  it("sends a request without a code to the error page", async () => {
    const supabase = useSupabase()

    const response = await callback("")

    expect(supabase.client.auth.exchangeCodeForSession).not.toHaveBeenCalled()
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth/auth-code-error"
    )
  })
})
