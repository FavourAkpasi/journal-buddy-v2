import { describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { EntryView } from "../entry-view"

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("../../actions", () => ({ deleteEntry: vi.fn() }))

const renderEntry = (content: string) =>
  renderWithProviders(
    <EntryView
      entry={{
        id: "e1",
        title: "Monday",
        content,
        created_at: "2026-12-01T10:00:00Z",
      }}
    />
  )

describe("EntryView", () => {
  it("renders the entry's formatting", () => {
    renderEntry("<p>A <strong>good</strong> day</p>")

    expect(screen.getByRole("heading", { name: "Monday" })).toBeVisible()
    expect(screen.getByText("good").tagName).toBe("STRONG")
  })

  it("strips scripts and event handlers from the stored HTML", () => {
    const { container } = renderEntry(
      '<p onclick="alert(1)">Hi</p><img src="x" onerror="alert(1)"><script>alert(1)</script>'
    )

    expect(screen.getByText("Hi")).not.toHaveAttribute("onclick")
    // Scoped to the entry body: next-themes adds a script of its own.
    const body = container.querySelector(".prose")
    expect(body?.innerHTML).toBe("<p>Hi</p>")
  })

  it("labels its icon-only actions", () => {
    renderEntry("<p>Hi</p>")

    expect(
      screen.getByRole("link", { name: "Chat about this entry" })
    ).toHaveAttribute("href", "/chat?entryId=e1")
    expect(screen.getByRole("link", { name: "Edit entry" })).toHaveAttribute(
      "href",
      "/entries/e1/edit"
    )
    expect(
      screen.getByRole("link", { name: "Back to Entries" })
    ).toHaveAttribute("href", "/entries")
  })
})
