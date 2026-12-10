import { describe, expect, it } from "vitest"

import { isNavItemActive } from "@/lib/nav"

const home = { url: "/" }
const entries = { url: "/entries" }
const discussions = { url: "/discussions", matches: ["/chat"] }

describe("isNavItemActive", () => {
  it("only matches the home tab exactly", () => {
    expect(isNavItemActive("/", home)).toBe(true)
    expect(isNavItemActive("/entries", home)).toBe(false)
  })

  it("matches a tab's own route and anything nested under it", () => {
    expect(isNavItemActive("/entries", entries)).toBe(true)
    expect(isNavItemActive("/entries/123", entries)).toBe(true)
    expect(isNavItemActive("/entries/123/edit", entries)).toBe(true)
  })

  it("doesn't match routes that merely share a prefix", () => {
    expect(isNavItemActive("/entries-archive", entries)).toBe(false)
  })

  it("matches extra routes that belong to the tab", () => {
    expect(isNavItemActive("/chat", discussions)).toBe(true)
    expect(isNavItemActive("/discussions", discussions)).toBe(true)
    expect(isNavItemActive("/entries", discussions)).toBe(false)
  })
})
