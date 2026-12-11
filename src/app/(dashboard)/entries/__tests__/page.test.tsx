import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { EntriesClient } from "../entries-view"
import EntriesPage from "../page"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  }),
}))
vi.mock("../entries-view", () => ({ EntriesClient: vi.fn(() => null) }))

const mockSupabase = (options: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

describe("EntriesPage", () => {
  it("lists the user's entries with plain-text excerpts, not their HTML", async () => {
    const supabase = mockSupabase({
      tables: {
        entries: {
          data: [
            {
              id: "e1",
              title: "Monday",
              content: "<p>Hello <img src=x onerror=alert(1)>world</p>",
              created_at: "2026-12-01T10:00:00Z",
            },
          ],
        },
      },
    })

    const page = await EntriesPage()

    expect(page.type).toBe(EntriesClient)
    expect(page.props.entries).toEqual([
      {
        id: "e1",
        title: "Monday",
        created_at: "2026-12-01T10:00:00Z",
        excerpt: "Hello world",
      },
    ])
    const query = supabase.queriesFor("entries")[0]
    // Never the embedding: 768 floats per entry the list doesn't need.
    expect(query.argsOf("select")).toEqual(["id, title, content, created_at"])
    expect(query.argsOf("eq")).toEqual(["user_id", "user-1"])
  })

  it("caps the excerpt", async () => {
    mockSupabase({
      tables: {
        entries: {
          data: [
            {
              id: "e1",
              title: "Long",
              content: `<p>${"a".repeat(1000)}</p>`,
              created_at: "",
            },
          ],
        },
      },
    })

    const page = await EntriesPage()

    expect(page.props.entries[0].excerpt).toHaveLength(300)
  })

  it("sends a signed-out user to login", async () => {
    mockSupabase({ user: null })

    await expect(EntriesPage()).rejects.toThrow("NEXT_REDIRECT /login")
  })
})
