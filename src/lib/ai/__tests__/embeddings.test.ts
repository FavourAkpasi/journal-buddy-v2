// @vitest-environment node
import { embed } from "ai"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL_ID,
  embedEntry,
  embedQuery,
  entryEmbeddingText,
} from "@/lib/ai/embeddings"

vi.mock("ai", () => ({ embed: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({
  google: { embeddingModel: (id: string) => ({ modelId: id }) },
}))

const vector = (length = EMBEDDING_DIMENSIONS) =>
  Array.from({ length }, () => 0.1)

const lastCall = () =>
  vi.mocked(embed).mock.calls.at(-1)?.[0] as unknown as {
    model: { modelId: string }
    value: string
    providerOptions: {
      google: { outputDimensionality: number; taskType: string }
    }
    telemetry: object
  }

describe("embeddings", () => {
  beforeEach(() => {
    vi.mocked(embed).mockResolvedValue({ embedding: vector() } as never)
  })

  it("matches the 768-dim entries.embedding column", () => {
    expect(EMBEDDING_DIMENSIONS).toBe(768)
  })

  it("embeds entries as retrieval documents", async () => {
    await embedEntry("A good day", "Went for a walk.")

    expect(lastCall()).toMatchObject({
      model: { modelId: EMBEDDING_MODEL_ID },
      value: "A good day\n\nWent for a walk.",
      providerOptions: {
        google: { outputDimensionality: 768, taskType: "RETRIEVAL_DOCUMENT" },
      },
      telemetry: { recordInputs: false, recordOutputs: false },
    })
  })

  it("embeds chat messages as retrieval queries with the same model and size", async () => {
    await embedQuery("How have I been feeling?")

    expect(lastCall()).toMatchObject({
      model: { modelId: EMBEDDING_MODEL_ID },
      value: "How have I been feeling?",
      providerOptions: {
        google: { outputDimensionality: 768, taskType: "RETRIEVAL_QUERY" },
      },
    })
  })

  it("rejects a vector of the wrong size instead of storing it", async () => {
    vi.mocked(embed).mockResolvedValue({ embedding: vector(3072) } as never)

    await expect(embedQuery("hi")).rejects.toThrow(/768-dim/)
  })

  it("uses just the title when there is no body", () => {
    expect(entryEmbeddingText("Title only", "")).toBe("Title only")
  })
})
