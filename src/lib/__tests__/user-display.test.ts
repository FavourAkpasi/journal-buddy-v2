import { describe, expect, it } from "vitest"

import { capitalizeFirst, getInitials } from "../user-display"

describe("getInitials", () => {
  it.each([
    ["ada", "A"],
    ["Ada Lovelace", "AL"],
    ["ada lovelace", "AL"],
    ["Ada King Lovelace", "AK"],
    ["  ada   lovelace  ", "AL"],
    ["émile zola", "ÉZ"],
  ])("%j → %j", (name, initials) => {
    expect(getInitials(name)).toBe(initials)
  })

  it("falls back to the email's first letter without a name", () => {
    expect(getInitials(undefined, "ada@example.com")).toBe("A")
    expect(getInitials("   ", "ada@example.com")).toBe("A")
  })

  it("falls back to ? with neither a name nor an email", () => {
    expect(getInitials(null, null)).toBe("?")
  })
})

describe("capitalizeFirst", () => {
  it.each([
    ["ada", "Ada"],
    ["ada lovelace", "Ada lovelace"],
    ["Ada", "Ada"],
    ["  ada ", "Ada"],
    ["émile", "Émile"],
    ["", ""],
    [undefined, ""],
  ])("%j → %j", (name, expected) => {
    expect(capitalizeFirst(name)).toBe(expected)
  })
})
