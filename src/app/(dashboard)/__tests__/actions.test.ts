// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"

import { createSupabaseMock, formDataOf } from "@tests/integration"

import { embedEntry } from "@/lib/ai/embeddings"
import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { createEntry } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/ai/embeddings", () => ({ embedEntry: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))

const VECTOR = Array.from({ length: 768 }, (_, i) => i / 768)

const validEntry = {
  title: "A good day",
  content: "<p>Went for a walk.</p>",
  plainText: "Went for a walk.",
}

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

describe("createEntry", () => {
  beforeEach(() => {
    vi.mocked(reportError).mockClear()
    vi.mocked(embedEntry).mockResolvedValue(VECTOR)
  })

  it("rejects signed-out users", async () => {
    useSupabase({ user: null })

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "Not authenticated",
    })
    expect(embedEntry).not.toHaveBeenCalled()
  })

  it("requires a title and content", async () => {
    useSupabase()

    const result = await createEntry(formDataOf({ ...validEntry, title: "" }))

    expect(result).toEqual({ error: "Title and content are required" })
  })

  it("embeds the title and plain text and stores the vector", async () => {
    const supabase = useSupabase({
      tables: { entries: { data: { id: "entry-1" }, error: null } },
    })

    const result = await createEntry(formDataOf(validEntry))

    expect(result).toEqual({
      success: "Entry created successfully",
      entryId: "entry-1",
    })
    expect(embedEntry).toHaveBeenCalledWith("A good day", "Went for a walk.")

    const [insert] = supabase.queriesFor("entries")
    const [row] = insert.argsOf("insert") as [Record<string, unknown>]
    expect(row).toMatchObject({
      user_id: "user-1",
      title: validEntry.title,
      content: validEntry.content,
    })
    expect(row.embedding).toBe(VECTOR)
    expect(revalidatePath).toHaveBeenCalledWith("/entries")
  })

  it("falls back to text from the HTML when plain text is missing", async () => {
    useSupabase({ tables: { entries: { data: { id: "entry-1" } } } })

    await createEntry(
      formDataOf({
        title: "A good day",
        content: "<p>Went for a <strong>walk</strong>.</p><p>Felt calm.</p>",
      })
    )

    expect(embedEntry).toHaveBeenCalledWith(
      "A good day",
      "Went for a walk.\n\nFelt calm."
    )
  })

  it("surfaces database errors", async () => {
    useSupabase({
      tables: { entries: { data: null, error: { message: "db down" } } },
    })

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "db down",
    })
    expect(reportError).toHaveBeenCalledWith(
      { message: "db down" },
      { action: "entries.create" }
    )
  })

  it("returns a friendly error when embedding fails", async () => {
    useSupabase()
    vi.mocked(embedEntry).mockRejectedValue(new Error("quota"))

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "Failed to process entry. Please try again.",
    })
    expect(reportError).toHaveBeenCalledWith(new Error("quota"), {
      action: "entries.create",
    })
  })
})
