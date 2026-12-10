// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest"

import { authRedirectUrl, safeNextPath, siteOrigin } from "../auth-redirect"

describe("safeNextPath", () => {
  it.each([
    ["/", "/"],
    ["/entries", "/entries"],
    ["/entries/abc?view=list#top", "/entries/abc?view=list#top"],
  ])("keeps the same-site path %s", (next, expected) => {
    expect(safeNextPath(next)).toBe(expected)
  })

  it.each([
    null,
    undefined,
    "",
    "entries",
    "https://evil.com",
    "//evil.com",
    "///evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "@evil.com",
    "javascript:alert(1)",
  ])("falls back to / for %j", (next) => {
    expect(safeNextPath(next)).toBe("/")
  })
})

describe("siteOrigin", () => {
  it("uses the Origin header that server actions send", () => {
    const headers = new Headers({
      origin: "https://journal-buddy-v2.vercel.app",
      host: "internal:3000",
    })
    expect(siteOrigin(headers)).toBe("https://journal-buddy-v2.vercel.app")
  })

  it("falls back to the forwarded host and protocol", () => {
    const headers = new Headers({
      "x-forwarded-host": "preview.vercel.app",
      "x-forwarded-proto": "https",
      host: "internal:3000",
    })
    expect(siteOrigin(headers)).toBe("https://preview.vercel.app")
  })

  it("assumes http for localhost and https elsewhere", () => {
    expect(siteOrigin(new Headers({ host: "localhost:3000" }))).toBe(
      "http://localhost:3000"
    )
    expect(siteOrigin(new Headers({ host: "example.com" }))).toBe(
      "https://example.com"
    )
  })

  it("ignores an opaque 'null' origin", () => {
    const headers = new Headers({ origin: "null", host: "example.com" })
    expect(siteOrigin(headers)).toBe("https://example.com")
  })

  it("returns null without any host information", () => {
    expect(siteOrigin(new Headers())).toBeNull()
  })
})

describe("authRedirectUrl", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("prefers the forwarded host outside development", () => {
    vi.stubEnv("NODE_ENV", "production")
    const request = new Request("http://internal:3000/auth/callback", {
      headers: { "x-forwarded-host": "journal-buddy-v2.vercel.app" },
    })
    expect(authRedirectUrl(request, "/entries")).toBe(
      "https://journal-buddy-v2.vercel.app/entries"
    )
  })

  it("uses the request origin in development", () => {
    vi.stubEnv("NODE_ENV", "development")
    const request = new Request("http://localhost:3000/auth/callback", {
      headers: { "x-forwarded-host": "something-else" },
    })
    expect(authRedirectUrl(request, "/")).toBe("http://localhost:3000/")
  })

  it("uses the request origin when there is no forwarded host", () => {
    vi.stubEnv("NODE_ENV", "production")
    const request = new Request("https://example.com/auth/callback")
    expect(authRedirectUrl(request, "/")).toBe("https://example.com/")
  })
})
