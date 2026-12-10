// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { embed } from "ai"

import { createSupabaseMock, formDataOf } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { deleteEntry } from "../actions"
import { updateEntry } from "../edit-actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("ai", () => ({ embed: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({
  google: { textEmbeddingModel: (id: string) => ({ modelId: id }) },
}))

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

describe("deleteEntry", () => {
  it("rejects signed-out users", async () => {
    useSupabase({ user: null })
    expect(await deleteEntry("e1")).toEqual({ error: "Not authenticated" })
  })

  it("only deletes the signed-in user's entry", async () => {
    const supabase = useSupabase()

    expect(await deleteEntry("e1")).toEqual({
      success: "Entry deleted successfully",
    })

    const [query] = supabase.queriesFor("entries")
    expect(query.calls).toEqual(
      expect.arrayContaining([
        { method: "delete", args: [] },
        { method: "eq", args: ["id", "e1"] },
        { method: "eq", args: ["user_id", "user-1"] },
      ])
    )
  })
})

describe("updateEntry", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(embed).mockResolvedValue({ embedding: [0.1, 0.2] } as never)
  })

  it("requires id, title and content", async () => {
    useSupabase()
    expect(await updateEntry(formDataOf({ title: "t", content: "c" }))).toEqual(
      { error: "Missing required fields" }
    )
  })

  it("re-embeds and updates the signed-in user's entry", async () => {
    const supabase = useSupabase()

    const result = await updateEntry(
      formDataOf({ id: "e1", title: "t", content: "<p>c</p>", plainText: "c" })
    )

    expect(result).toEqual({ success: "Entry updated successfully" })
    const [query] = supabase.queriesFor("entries")
    expect(query.argsOf("update")?.[0]).toMatchObject({
      title: "t",
      content: "<p>c</p>",
      embedding: [0.1, 0.2],
    })
    expect(query.calls).toEqual(
      expect.arrayContaining([{ method: "eq", args: ["user_id", "user-1"] }])
    )
  })
})
