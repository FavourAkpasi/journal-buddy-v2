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

const confirm = (query: string) =>
  GET(new Request(`http://localhost:3000/auth/confirm${query}`))

describe("GET /auth/confirm", () => {
  it("verifies the token hash and redirects home", async () => {
    const supabase = useSupabase()

    const response = await confirm("?token_hash=hash123&type=email")

    expect(supabase.client.auth.verifyOtp).toHaveBeenCalledWith({
      type: "email",
      token_hash: "hash123",
    })
    expect(response.headers.get("location")).toBe("http://localhost:3000/")
  })

  it("honours a same-site next and ignores an off-site one", async () => {
    useSupabase()

    const inside = await confirm("?token_hash=h&type=signup&next=/settings")
    const outside = await confirm(
      "?token_hash=h&type=signup&next=https://evil.com"
    )

    expect(inside.headers.get("location")).toBe(
      "http://localhost:3000/settings"
    )
    expect(outside.headers.get("location")).toBe("http://localhost:3000/")
  })

  it("sends an invalid or expired token to the error page", async () => {
    const supabase = useSupabase()
    supabase.client.auth.verifyOtp.mockResolvedValueOnce({
      data: {},
      error: new Error("Token has expired or is invalid"),
    } as never)

    const response = await confirm("?token_hash=h&type=email")

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth/auth-code-error"
    )
  })

  it.each([
    ["no token", "?type=email"],
    ["no type", "?token_hash=h"],
    ["an unknown type", "?token_hash=h&type=sms"],
  ])("rejects a link with %s without calling Supabase", async (_, query) => {
    const supabase = useSupabase()

    const response = await confirm(query)

    expect(supabase.client.auth.verifyOtp).not.toHaveBeenCalled()
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth/auth-code-error"
    )
  })
})
