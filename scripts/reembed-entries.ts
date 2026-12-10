/**
 * Re-embeds every journal entry with the current model (see
 * src/lib/ai/embeddings.ts). Run after changing the embedding model, task type
 * or dimensions — old vectors can't be compared with new ones.
 *
 *   SUPABASE_SERVICE_ROLE_KEY=… npm run reembed            # dry run: counts only
 *   SUPABASE_SERVICE_ROLE_KEY=… npm run reembed -- --apply # writes embeddings
 *
 * Needs the service role key because it updates every user's entries (RLS
 * would otherwise limit it to one user). Pass it inline — never commit it.
 * Reads NEXT_PUBLIC_SUPABASE_URL and GOOGLE_GENERATIVE_AI_API_KEY from .env.
 * Logs entry ids and counts only, never journal content.
 */
import { existsSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { createClient } from "@supabase/supabase-js"

import { embedEntry } from "../src/lib/ai/embeddings.ts"
import { htmlToPlainText } from "../src/lib/html-to-text.ts"

type EntryRow = { id: string; title: string; content: string }

type EntriesStore = {
  /** Entries ordered by id, `from`/`to` inclusive (Supabase `range`). */
  page: (from: number, to: number) => Promise<EntryRow[]>
  setEmbedding: (id: string, embedding: number[]) => Promise<void>
}

type ReembedOptions = {
  store: EntriesStore
  embed: (title: string, plainText: string) => Promise<number[]>
  apply: boolean
  pageSize?: number
  log?: (line: string) => void
}

export type ReembedResult = { seen: number; updated: number; failed: string[] }

export const reembedEntries = async ({
  store,
  embed,
  apply,
  pageSize = 100,
  log = console.log,
}: ReembedOptions): Promise<ReembedResult> => {
  const result: ReembedResult = { seen: 0, updated: 0, failed: [] }

  for (let from = 0; ; from += pageSize) {
    const rows = await store.page(from, from + pageSize - 1)

    for (const row of rows) {
      result.seen++
      if (!apply) continue
      try {
        const embedding = await embed(row.title, htmlToPlainText(row.content))
        await store.setEmbedding(row.id, embedding)
        result.updated++
      } catch (error) {
        result.failed.push(row.id)
        const reason = error instanceof Error ? error.message : String(error)
        log(`  failed ${row.id}: ${reason}`)
      }
    }

    if (rows.length < pageSize) break
  }

  const mode = apply ? "Re-embedded" : "Dry run — would re-embed"
  log(
    `${mode} ${apply ? result.updated : result.seen}/${result.seen} entries` +
      (result.failed.length ? `, ${result.failed.length} failed` : "")
  )
  return result
}

const requireEnv = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const main = async () => {
  if (existsSync(".env")) process.loadEnvFile(".env")

  const supabase = createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false } }
  )
  requireEnv("GOOGLE_GENERATIVE_AI_API_KEY")

  const store: EntriesStore = {
    page: async (from, to) => {
      const { data, error } = await supabase
        .from("entries")
        .select("id, title, content")
        .order("id")
        .range(from, to)
      if (error) throw new Error(error.message)
      return data ?? []
    },
    setEmbedding: async (id, embedding) => {
      const { error } = await supabase
        .from("entries")
        .update({ embedding })
        .eq("id", id)
      if (error) throw new Error(error.message)
    },
  }

  const apply = process.argv.includes("--apply")
  const { failed } = await reembedEntries({ store, embed: embedEntry, apply })
  if (failed.length) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
