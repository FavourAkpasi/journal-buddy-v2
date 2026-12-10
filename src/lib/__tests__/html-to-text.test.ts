import { describe, expect, it } from "vitest"

import { htmlToPlainText } from "@/lib/html-to-text"

describe("htmlToPlainText", () => {
  it("separates blocks with a blank line, like Tiptap's getText", () => {
    expect(htmlToPlainText("<p>First.</p><p>Second.</p>")).toBe(
      "First.\n\nSecond."
    )
  })

  it("drops inline formatting", () => {
    expect(
      htmlToPlainText("<p>A <strong>bold</strong> and <em>quiet</em> day</p>")
    ).toBe("A bold and quiet day")
  })

  it("keeps hard line breaks and list items", () => {
    expect(
      htmlToPlainText(
        "<p>one<br>two</p><ul><li><p>milk</p></li><li><p>eggs</p></li></ul>"
      )
    ).toBe("one\ntwo\n\nmilk\n\neggs")
  })

  it("decodes entities", () => {
    expect(
      htmlToPlainText("<p>Tom &amp; Jerry &lt;3 &#39;hi&#39; &#x1F600;</p>")
    ).toBe("Tom & Jerry <3 'hi' 😀")
  })

  it("returns an empty string for an empty editor", () => {
    expect(htmlToPlainText("<p></p>")).toBe("")
  })
})
