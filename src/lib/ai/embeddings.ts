import { google } from "@ai-sdk/google"
import { embed } from "ai"

import { PRIVATE_TELEMETRY } from "./telemetry.ts"

/**
 * The single source of truth for journal embeddings. Entries (create, update,
 * backfill) and chat queries MUST go through here so every vector lives in the
 * same space — mixing models or dimensions makes similarity search return
 * garbage without any error.
 *
 * Keep this module free of `@/` imports: `scripts/reembed-entries.ts` loads it
 * directly with Node.
 */

export const EMBEDDING_MODEL_ID = "gemini-embedding-001"

/** Must match `entries.embedding vector(768)` in supabase/schema.sql. */
export const EMBEDDING_DIMENSIONS = 768

type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"

const embedText = async (value: string, taskType: EmbeddingTaskType) => {
  const { embedding } = await embed({
    model: google.embeddingModel(EMBEDDING_MODEL_ID),
    value,
    providerOptions: {
      google: { outputDimensionality: EMBEDDING_DIMENSIONS, taskType },
    },
    telemetry: PRIVATE_TELEMETRY,
  })

  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Expected a ${EMBEDDING_DIMENSIONS}-dim embedding from ${EMBEDDING_MODEL_ID}, got ${embedding.length}`
    )
  }

  return embedding
}

/** The text an entry is embedded from. */
export const entryEmbeddingText = (title: string, plainText: string) =>
  `${title}\n\n${plainText}`.trim()

/** Embeds a journal entry for storage in `entries.embedding`. */
export const embedEntry = (title: string, plainText: string) =>
  embedText(entryEmbeddingText(title, plainText), "RETRIEVAL_DOCUMENT")

/** Embeds a chat message to search entries with `match_documents`. */
export const embedQuery = (text: string) => embedText(text, "RETRIEVAL_QUERY")
