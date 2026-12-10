import { describe, expect, it } from "vitest"

import {
  MAX_HOBBIES,
  hobbyError,
  normalizeHobby,
  sanitizeHobbies,
} from "../hobbies"

const tenHobbies = Array.from({ length: MAX_HOBBIES }, (_, i) => `Hobby ${i}`)

describe("normalizeHobby", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeHobby("  rock   climbing ")).toBe("rock climbing")
  })
})

describe("hobbyError", () => {
  it("accepts a new hobby", () => {
    expect(hobbyError(["Chess"], "Hiking")).toBeNull()
  })

  it.each([
    [[], "   ", "Enter a hobby first."],
    [["Chess"], " chess ", '"chess" is already added.'],
    [tenHobbies, "One more", "You can add up to 10 hobbies."],
    [[], "x".repeat(41), "Keep each hobby under 40 characters."],
  ])("rejects %j + %j", (hobbies, hobby, error) => {
    expect(hobbyError(hobbies, hobby)).toBe(error)
  })
})

describe("sanitizeHobbies", () => {
  it("normalises, drops blanks, duplicates and over-long entries", () => {
    expect(
      sanitizeHobbies([" Chess ", "", "chess", "x".repeat(41), "Hiking"])
    ).toEqual(["Chess", "Hiking"])
  })

  it("keeps at most 10", () => {
    expect(sanitizeHobbies([...tenHobbies, "Eleventh"])).toEqual(tenHobbies)
  })
})
