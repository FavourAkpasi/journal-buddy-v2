// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { reembedEntries } from "../reembed-entries.ts"

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }))
vi.mock("../../src/lib/ai/embeddings.ts", () => ({ embedEntry: vi.fn() }))

const entries = Array.from({ length: 5 }, (_, i) => ({
  id: `e${i}`,
  title: `Title ${i}`,
  content: `<p>Body ${i}</p>`,
}))

const createStore = () => {
  const saved = new Map<string, number[]>()
  return {
    saved,
    page: vi.fn(async (from: number, to: number) =>
      entries.slice(from, to + 1)
    ),
    setEmbedding: vi.fn(async (id: string, embedding: number[]) => {
      saved.set(id, embedding)
    }),
  }
}

describe("reembedEntries", () => {
  it("only counts entries on a dry run", async () => {
    const store = createStore()
    const embed = vi.fn()

    const result = await reembedEntries({
      store,
      embed,
      apply: false,
      pageSize: 2,
      log: () => {},
    })

    expect(result).toEqual({ seen: 5, updated: 0, failed: [] })
    expect(embed).not.toHaveBeenCalled()
    expect(store.setEmbedding).not.toHaveBeenCalled()
  })

  it("re-embeds every entry across pages from title + plain text", async () => {
    const store = createStore()
    const embed = vi.fn(async (title: string) => [title.length])

    const result = await reembedEntries({
      store,
      embed,
      apply: true,
      pageSize: 2,
      log: () => {},
    })

    expect(result).toEqual({ seen: 5, updated: 5, failed: [] })
    expect(store.page).toHaveBeenCalledTimes(3)
    expect(embed).toHaveBeenCalledWith("Title 0", "Body 0")
    expect([...store.saved.keys()]).toEqual(["e0", "e1", "e2", "e3", "e4"])
  })

  it("keeps going past a failure and reports it", async () => {
    const store = createStore()
    const embed = vi.fn(async (title: string) => {
      if (title === "Title 2") throw new Error("rate limited")
      return [1]
    })
    const log = vi.fn()

    const result = await reembedEntries({ store, embed, apply: true, log })

    expect(result).toEqual({ seen: 5, updated: 4, failed: ["e2"] })
    expect(log).toHaveBeenCalledWith("  failed e2: rate limited")
  })

  it("never logs journal content", async () => {
    const store = createStore()
    const log = vi.fn()

    await reembedEntries({
      store,
      embed: async () => {
        throw new Error("boom")
      },
      apply: true,
      log,
    })

    const output = log.mock.calls.flat().join("\n")
    expect(output).not.toMatch(/Body \d|Title \d/)
  })
})
