import { describe, expect, it, vi } from "vitest"

import {
  createSupabaseMock,
  renderWithProviders,
  screen,
} from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import ProfilePage from "../page"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("../profile-form", () => ({ ProfileForm: () => null }))

describe("ProfilePage", () => {
  it("counts the user's own entries and chats", async () => {
    const supabase = createSupabaseMock({
      tables: {
        profiles: { data: { full_name: "Ada" } },
        entries: { count: 12 },
        chats: { count: 3 },
      },
    })
    vi.mocked(createClient).mockResolvedValue(supabase.client as never)

    renderWithProviders(await ProfilePage())

    expect(screen.getByText("Total Entries").previousSibling).toHaveTextContent(
      "12"
    )
    expect(screen.getByText("Total Chats").previousSibling).toHaveTextContent(
      "3"
    )
    for (const table of ["entries", "chats"]) {
      const query = supabase.queriesFor(table)[0]
      expect(query.argsOf("select")).toEqual([
        "id",
        { count: "exact", head: true },
      ])
      expect(query.argsOf("eq")).toEqual(["user_id", "user-1"])
    }
  })
})
