// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { embed } from "ai"
import { revalidatePath } from "next/cache"

import { createSupabaseMock, formDataOf } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { createEntry } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("ai", () => ({ embed: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({
  google: { textEmbeddingModel: (id: string) => ({ modelId: id }) },
}))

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
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(embed).mockResolvedValue({
      embedding: Array.from({ length: 3072 }, (_, i) => i),
    } as never)
  })

  it("rejects signed-out users", async () => {
    useSupabase({ user: null })

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "Not authenticated",
    })
    expect(embed).not.toHaveBeenCalled()
  })

  it("requires a title and content", async () => {
    useSupabase()

    const result = await createEntry(formDataOf({ ...validEntry, title: "" }))

    expect(result).toEqual({ error: "Title and content are required" })
  })

  it("embeds title + plain text and stores a 768-dim vector", async () => {
    const supabase = useSupabase({
      tables: { entries: { data: { id: "entry-1" }, error: null } },
    })

    const result = await createEntry(formDataOf(validEntry))

    expect(result).toEqual({
      success: "Entry created successfully",
      entryId: "entry-1",
    })
    expect(vi.mocked(embed).mock.calls[0][0]).toMatchObject({
      value: "A good day\n\nWent for a walk.",
    })

    const [insert] = supabase.queriesFor("entries")
    const [row] = insert.argsOf("insert") as [Record<string, unknown>]
    expect(row).toMatchObject({
      user_id: "user-1",
      title: validEntry.title,
      content: validEntry.content,
    })
    expect(row.embedding).toHaveLength(768)
    expect(revalidatePath).toHaveBeenCalledWith("/entries")
  })

  it("surfaces database errors", async () => {
    useSupabase({
      tables: { entries: { data: null, error: { message: "db down" } } },
    })

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "db down",
    })
  })

  it("returns a friendly error when embedding fails", async () => {
    useSupabase()
    vi.mocked(embed).mockRejectedValue(new Error("quota"))

    expect(await createEntry(formDataOf(validEntry))).toEqual({
      error: "Failed to process entry. Please try again.",
    })
  })
})
