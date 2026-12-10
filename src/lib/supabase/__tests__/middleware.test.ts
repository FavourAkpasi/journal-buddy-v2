// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { createServerClient } from "@supabase/ssr"
import { NextRequest } from "next/server"


import { updateSession } from "../middleware"

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }))

const withUser = (user: { id: string } | null) =>
  vi.mocked(createServerClient).mockReturnValue({
    auth: { getUser: async () => ({ data: { user } }) },
  } as never)

const request = (path: string) =>
  new NextRequest(new URL(path, "http://localhost:3000"))

describe("updateSession", () => {
  it("redirects signed-out users to /login", async () => {
    withUser(null)

    const res = await updateSession(request("/entries"))

    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost:3000/login")
  })

  it.each(["/login", "/auth/callback"])(
    "lets signed-out users reach %s",
    async (path) => {
      withUser(null)
      const res = await updateSession(request(path))
      expect(res.headers.get("location")).toBeNull()
    }
  )

  it("lets signed-in users through", async () => {
    withUser({ id: "user-1" })
    const res = await updateSession(request("/entries"))
    expect(res.headers.get("location")).toBeNull()
  })
})
