// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

describe("getAuthUser", () => {
  it("reads the user from the verified token, without calling getUser", async () => {
    const supabase = useSupabase({
      user: {
        id: "user-1",
        email: "ada@example.com",
        user_metadata: { full_name: "Ada", avatar_url: "https://a.example/x" },
      },
    })

    expect(await getAuthUser()).toEqual({
      id: "user-1",
      email: "ada@example.com",
      user_metadata: { full_name: "Ada", avatar_url: "https://a.example/x" },
    })
    expect(supabase.client.auth.getClaims).toHaveBeenCalledTimes(1)
    expect(supabase.client.auth.getUser).not.toHaveBeenCalled()
  })

  it("is null when signed out", async () => {
    useSupabase({ user: null })

    expect(await getAuthUser()).toBeNull()
  })

  it("is null when the token can't be verified", async () => {
    const supabase = useSupabase()
    supabase.client.auth.getClaims.mockResolvedValueOnce({
      data: null,
      error: { name: "AuthInvalidJwtError", message: "Invalid JWT" },
    } as never)

    expect(await getAuthUser()).toBeNull()
  })

  it("defaults missing metadata to {}", async () => {
    const supabase = useSupabase()
    supabase.client.auth.getClaims.mockResolvedValueOnce({
      data: { claims: { sub: "user-1" } },
      error: null,
    } as never)

    expect(await getAuthUser()).toEqual({
      id: "user-1",
      email: undefined,
      user_metadata: {},
    })
  })
})
