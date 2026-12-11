import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { Markdown } from "@/components/markdown"

// The rendered Markdown only — next-themes adds a <script> of its own.
const renderMarkdown = (markdown: string) =>
  renderWithProviders(<Markdown>{markdown}</Markdown>).container.querySelector(
    ".prose"
  ) as HTMLElement

describe("Markdown", () => {
  it("renders the formatting the AI uses", () => {
    renderMarkdown(
      "You're **not alone** in _this_.\n\n- Rest\n- Write it down\n\n1. One\n2. Two\n\n~~old~~"
    )

    expect(screen.getByText("not alone").tagName).toBe("STRONG")
    expect(screen.getByText("this").tagName).toBe("EM")
    expect(screen.getAllByRole("list")).toHaveLength(2)
    expect(screen.getByText("Write it down").tagName).toBe("LI")
    expect(screen.getByText("old").tagName).toBe("DEL")
  })

  it("never renders raw HTML", () => {
    const container = renderMarkdown(
      'Hi <img src=x onerror="alert(1)"> <script>alert(1)</script><b>bold?</b>'
    )

    expect(container.querySelector("img, script, b")).toBeNull()
  })

  it("drops images but keeps their alt text", () => {
    const container = renderMarkdown(
      "Look: ![a sunset](https://evil.example/track?entry=secret)"
    )

    expect(container.querySelector("img")).toBeNull()
    expect(container).toHaveTextContent("Look: a sunset")
  })

  it("opens links in a new tab without the opener or referrer", () => {
    renderMarkdown("[Breathing exercise](https://example.com/breathe)")

    const link = screen.getByRole("link", { name: "Breathing exercise" })
    expect(link).toHaveAttribute("href", "https://example.com/breathe")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow")
  })

  it("strips unsafe link targets", () => {
    renderMarkdown("[click me](javascript:alert(1))")

    expect(screen.getByText("click me")).not.toHaveAttribute(
      "href",
      expect.stringContaining("javascript")
    )
  })

  it("links bare URLs", () => {
    renderMarkdown("See https://example.com today")

    expect(
      screen.getByRole("link", { name: "https://example.com" })
    ).toBeVisible()
  })
})
