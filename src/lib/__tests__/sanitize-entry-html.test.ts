import { describe, expect, it } from "vitest"

import { sanitizeEntryHtml } from "@/lib/sanitize-entry-html"

describe("sanitizeEntryHtml", () => {
  it("keeps the editor's own markup", () => {
    const html =
      "<h2>Today</h2><p>A <strong>good</strong> <em>day</em>, <s>not</s> <u>bad</u>.</p>" +
      '<ul><li><p>one</p></li></ul><ol start="3"><li><p>three</p></li></ol>' +
      '<blockquote><p>quote</p></blockquote><pre><code class="language-ts">x</code></pre><hr>'

    expect(sanitizeEntryHtml(html)).toBe(html.replace("<hr>", "<hr />"))
  })

  it.each([
    ["<p>hi</p><script>alert(1)</script>", "<p>hi</p>"],
    ['<img src="x" onerror="alert(1)">', ""],
    ['<p onclick="alert(1)">hi</p>', "<p>hi</p>"],
    ['<p style="position:fixed">hi</p>', "<p>hi</p>"],
    ['<iframe src="https://evil.example"></iframe>', ""],
    ['<code class="evil">x</code>', "<code>x</code>"],
  ])("removes %s", (html, expected) => {
    expect(sanitizeEntryHtml(html)).toBe(expected)
  })

  it.each([
    ["javascript:alert(1)"],
    ["data:text/html,<script>alert(1)</script>"],
    ["//evil.example"],
  ])("drops a %s link target", (href) => {
    expect(sanitizeEntryHtml(`<a href="${href}">x</a>`)).not.toContain("href")
  })

  it("opens links in a new tab without the opener or referrer", () => {
    expect(
      sanitizeEntryHtml('<a href="https://example.com" target="_self">x</a>')
    ).toBe(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow">x</a>'
    )
  })
})
