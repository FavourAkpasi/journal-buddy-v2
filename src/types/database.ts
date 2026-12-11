/**
 * Row shapes for the Supabase tables in `supabase/schema.sql`, plus the
 * projections the UI reads. Hand-written — keep in sync with the schema.
 */

export type Entry = {
  id: string
  user_id: string
  title: string
  /** HTML from the Tiptap editor. */
  content: string
  tags: string[]
  created_at: string
  updated_at: string
}

/** The slice of an entry the new-chat dialog lists. */
export type EntrySummary = Pick<Entry, "id" | "title" | "created_at">

/** An entry on the /entries list: a plain-text excerpt instead of its HTML. */
export type EntryListItem = EntrySummary & { excerpt: string }

export type ProfilePreferences = {
  age?: number | null
  hobbies?: string[]
  /** What the user calls the AI companion (Settings → AI Preferences). */
  ai_name?: string
  /** Whether the AI may suggest topics from past entries unprompted. */
  proactive_mode?: boolean
}

export type ProfileStats = {
  total_entries?: number
  total_chats?: number
  last_entry_date?: string | null
}

export type Profile = {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  preferences: ProfilePreferences | null
  stats: ProfileStats | null
  created_at: string
  updated_at: string
}

export type MessageRole = "user" | "assistant"

export type Message = {
  id: string
  chat_id: string
  role: MessageRole
  content: string
  created_at: string
}

/** A chat as listed on /discussions (see `getAllChats`). */
export type ChatSummary = {
  id: string
  title: string
  created_at: string
  updated_at: string
  messageCount: number
  lastMessage: string | null
  lastMessageTime: string
}

/** A row returned by the `match_documents` RPC. */
export type MatchedDocument = {
  id: string
  title: string
  content: string
  similarity: number
}
