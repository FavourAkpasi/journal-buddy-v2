import { describe, expect, it } from "vitest"

import { entryFormData, entrySchema, isEmptyEntryHtml } from "../entry-form"

describe("isEmptyEntryHtml", () => {
  it.each(["", "<p></p>", "<p>   </p>", "<p></p><p><br></p>"])(
    "treats %j as empty",
    (html) => {
      expect(isEmptyEntryHtml(html)).toBe(true)
    }
  )

  it("sees real text", () => {
    expect(isEmptyEntryHtml("<p>Hello</p>")).toBe(false)
  })
})

describe("entrySchema", () => {
  const errorsFor = (values: { title: string; content: string }) => {
    const result = entrySchema.safeParse(values)
    return result.success ? [] : result.error.issues.map((i) => i.message)
  }

  it("accepts a title and a body", () => {
    expect(errorsFor({ title: "A day", content: "<p>Hi</p>" })).toEqual([])
  })

  it("requires a non-blank title and body", () => {
    expect(errorsFor({ title: "  ", content: "<p></p>" })).toEqual([
      "Give your entry a title.",
      "Write something in your entry.",
    ])
  })

  it("caps the title length", () => {
    expect(errorsFor({ title: "x".repeat(201), content: "<p>Hi</p>" })).toEqual(
      ["Keep the title under 200 characters."]
    )
  })
})

describe("entryFormData", () => {
  it("trims the title and derives the plain text from the HTML", () => {
    const formData = entryFormData({
      title: "  A day ",
      content: "<p>Hi</p><p>there &amp; back</p>",
    })
    expect(Object.fromEntries(formData)).toEqual({
      title: "A day",
      content: "<p>Hi</p><p>there &amp; back</p>",
      plainText: "Hi\n\nthere & back",
    })
  })
})
