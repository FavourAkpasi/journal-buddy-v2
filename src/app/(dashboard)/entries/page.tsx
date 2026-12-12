import { redirect } from "next/navigation"

import { htmlToPlainText } from "@/lib/html-to-text"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"
import type { EntryListItem } from "@/types/database"

import { EntriesClient } from "./entries-view"

export const dynamic = "force-dynamic"

/** Enough text to fill the cards' 2–3 clamped lines. */
const EXCERPT_LENGTH = 300

const EntriesPage = async () => {
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    redirect("/login")
  }

  // Only what the list shows: no embedding, and plain text instead of the
  // entry HTML, so the list never renders stored markup.
  const { data } = await supabase
    .from("entries")
    .select("id, title, content, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const entries: EntryListItem[] = (data ?? []).map((entry) => ({
    id: entry.id,
    title: entry.title,
    created_at: entry.created_at,
    excerpt: htmlToPlainText(entry.content).slice(0, EXCERPT_LENGTH),
  }))

  return <EntriesClient entries={entries} />
}

export default EntriesPage
