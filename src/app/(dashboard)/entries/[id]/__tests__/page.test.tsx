import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { EntryView } from "../entry-view"
import EntryPage from "../page"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
}))
vi.mock("../entry-view", () => ({ EntryView: vi.fn(() => null) }))

const ENTRY = {
  id: "e1",
  title: "Monday",
  content: "<p>Hi</p>",
  created_at: "2026-12-01T10:00:00Z",
}

const renderPage = (options: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return {
    supabase,
    page: EntryPage({ params: Promise.resolve({ id: "e1" }) }),
  }
}

describe("EntryPage", () => {
  it("shows the user's entry", async () => {
    const { page, supabase } = renderPage({
      tables: { entries: { data: ENTRY } },
    })

    const element = await page

    expect(element.type).toBe(EntryView)
    expect(element.props.entry).toEqual(ENTRY)
    const query = supabase.queriesFor("entries")[0]
    expect(query.calls).toContainEqual({ method: "eq", args: ["id", "e1"] })
    expect(query.calls).toContainEqual({
      method: "eq",
      args: ["user_id", "user-1"],
    })
  })

  it("is not found when the entry isn't the user's", async () => {
    const { page } = renderPage({ tables: { entries: { data: null } } })

    await expect(page).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("is not found when signed out", async () => {
    const { page } = renderPage({ user: null })

    await expect(page).rejects.toThrow("NEXT_NOT_FOUND")
  })
})
