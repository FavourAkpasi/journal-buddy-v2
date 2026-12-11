import { afterEach, describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { ChatMessageBubble } from "../chat-message-bubble"

// jsdom has no layout, so fake the clamped paragraph's measurements.
const fakeTextHeight = (scrollHeight: number, clientHeight: number) => {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    scrollHeight
  )
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
    clientHeight
  )
}

describe("ChatMessageBubble", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("lets a long user message expand and collapse with a button", async () => {
    fakeTextHeight(200, 80)
    const { user } = renderWithProviders(
      <ChatMessageBubble
        message={{ id: "m1", role: "user", content: "A long entry" }}
      />
    )
    const text = screen.getByText("A long entry")

    expect(text).toHaveClass("line-clamp-4")
    const toggle = screen.getByRole("button", { name: "Show more" })
    expect(toggle).toHaveAttribute("aria-expanded", "false")

    await user.click(toggle)
    expect(text).not.toHaveClass("line-clamp-4")
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true"
    )

    await user.click(screen.getByRole("button", { name: "Show less" }))
    expect(text).toHaveClass("line-clamp-4")
  })

  it("has no button when the message fits", () => {
    fakeTextHeight(40, 40)
    renderWithProviders(
      <ChatMessageBubble message={{ id: "m1", role: "user", content: "Hi" }} />
    )

    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("never clamps the AI's replies", () => {
    fakeTextHeight(200, 80)
    renderWithProviders(
      <ChatMessageBubble
        message={{ id: "m1", role: "assistant", content: "A long reply" }}
      />
    )

    expect(screen.getByText("A long reply")).not.toHaveClass("line-clamp-4")
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("renders the AI's Markdown", () => {
    renderWithProviders(
      <ChatMessageBubble
        message={{
          id: "m1",
          role: "assistant",
          content: "That sounds **hard**.\n\n- Rest\n- Write",
        }}
      />
    )

    expect(screen.getByText("hard").tagName).toBe("STRONG")
    expect(screen.getByRole("list")).toBeInTheDocument()
  })

  it("shows the user's own Markdown characters as typed", () => {
    renderWithProviders(
      <ChatMessageBubble
        message={{ id: "m1", role: "user", content: "I felt **so** tired" }}
      />
    )

    expect(screen.getByText("I felt **so** tired")).toBeVisible()
  })
})
