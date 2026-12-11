import { beforeEach, describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen, within } from "@tests/integration"

import type { EntryListItem } from "@/types/database"

import { EntriesClient } from "../entries-view"

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("../actions", () => ({ deleteEntry: vi.fn() }))

const ENTRY: EntryListItem = {
  id: "e1",
  title: "Monday",
  created_at: "2026-12-01T10:00:00Z",
  excerpt: "Hello world",
}

describe("EntriesClient", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it.each([["grid"], ["list"]])(
    "shows each entry with separate, un-nested links in %s view",
    (view) => {
      localStorage.setItem("entries-view", view)
      renderWithProviders(<EntriesClient entries={[ENTRY]} />)

      expect(screen.getByRole("link", { name: "Monday" })).toHaveAttribute(
        "href",
        "/entries/e1"
      )
      expect(screen.getByText("Hello world")).toBeVisible()
      expect(screen.getByRole("link", { name: /Chat/ })).toHaveAttribute(
        "href",
        "/chat?entryId=e1"
      )
      expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
        "href",
        "/entries/e1/edit"
      )
      expect(
        screen.getByRole("button", { name: "Delete entry" })
      ).toBeInTheDocument()

      for (const link of screen.getAllByRole("link")) {
        expect(within(link).queryByRole("link")).toBeNull()
        expect(within(link).queryByRole("button")).toBeNull()
      }
    }
  )

  it("shows the empty state", () => {
    renderWithProviders(<EntriesClient entries={[]} />)

    expect(screen.getByText("No entries yet. Start writing!")).toBeVisible()
    expect(screen.getByRole("link", { name: "New Entry" })).toHaveAttribute(
      "href",
      "/"
    )
  })
})
