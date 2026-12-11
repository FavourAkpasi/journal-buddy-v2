import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { NewChatDialog } from "../new-chat-dialog"

describe("NewChatDialog", () => {
  it("offers a general chat and a chat about each entry, as links", async () => {
    const { user } = renderWithProviders(
      <NewChatDialog
        entries={[
          { id: "e1", title: "Monday", created_at: "2026-12-01T10:00:00Z" },
        ]}
      />
    )

    await user.click(screen.getByRole("button", { name: "Start New Chat" }))

    expect(screen.getByRole("link", { name: /General Chat/ })).toHaveAttribute(
      "href",
      "/chat"
    )
    expect(screen.getByRole("link", { name: /Monday/ })).toHaveAttribute(
      "href",
      "/chat?entryId=e1"
    )
  })

  it("says when there are no entries to discuss", async () => {
    const { user } = renderWithProviders(<NewChatDialog entries={[]} />)

    await user.click(screen.getByRole("button", { name: "Start New Chat" }))

    expect(
      screen.getByText(
        "No entries yet. Create your first entry to chat about it!"
      )
    ).toBeVisible()
  })
})
