// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { createServerClient } from "@supabase/ssr"
import { NextRequest } from "next/server"

import { updateSession } from "../middleware"

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }))

type CookieOptions = Parameters<typeof createServerClient>[2]["cookies"]

const getUser = vi.fn()

/** Mocks a client whose getClaims returns claims for `userId` (or none). */
const withUser = (
  userId: string | null,
  onGetClaims?: (cookies: CookieOptions) => void
) =>
  vi
    .mocked(createServerClient)
    .mockImplementation((_url, _key, { cookies }) => {
      return {
        auth: {
          getClaims: async () => {
            onGetClaims?.(cookies)
            return {
              data: userId ? { claims: { sub: userId } } : null,
              error: null,
            }
          },
          getUser,
        },
      } as never
    })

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

  it("lets signed-in users through without calling Supabase Auth's getUser", async () => {
    withUser("user-1")

    const res = await updateSession(request("/entries"))

    expect(res.headers.get("location")).toBeNull()
    expect(getUser).not.toHaveBeenCalled()
  })

  it("passes a refreshed session's cookies and no-cache headers on to the browser", async () => {
    withUser("user-1", (cookies) =>
      cookies.setAll?.(
        [{ name: "sb-token", value: "fresh", options: { path: "/" } }],
        { "Cache-Control": "private, no-cache, no-store, must-revalidate" }
      )
    )

    const res = await updateSession(request("/entries"))

    expect(res.cookies.get("sb-token")?.value).toBe("fresh")
    expect(res.headers.get("cache-control")).toBe(
      "private, no-cache, no-store, must-revalidate"
    )
  })
})
