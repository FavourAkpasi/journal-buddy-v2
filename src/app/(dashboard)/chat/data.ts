import { htmlToPlainText } from "@/lib/html-to-text"
import { reportError } from "@/lib/report-error"
import type { createClient } from "@/lib/supabase/server"
import type { Message } from "@/types/database"

// Server-only reads for the chat page. Plain functions, not Server Actions, so
// they aren't exposed as endpoints the browser can call.

type ServerClient = Awaited<ReturnType<typeof createClient>>

export type ChatMessage = Pick<Message, "id" | "role" | "content">

/** The entry a chat is about, as the chat shows it. */
export type ChatEntry = {
  id: string
  title: string
  /** The entry as plain text — the chat never renders entry HTML. */
  text: string
}

/** A chat's messages, oldest first. RLS limits them to the user's own chats. */
export const getChatMessages = async (
  supabase: ServerClient,
  chatId: string
): Promise<ChatMessage[]> => {
  const { data, error } = await supabase
    .from("messages")
    .select("id, role, content")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true })

  if (error) {
    reportError(error, { action: "chat.load_messages" })
    return []
  }
  return (data as ChatMessage[] | null) ?? []
}

/** The user's entry with this id, or `null` if it doesn't exist or isn't theirs. */
export const getChatEntry = async (
  supabase: ServerClient,
  userId: string,
  entryId: string
): Promise<ChatEntry | null> => {
  const { data } = await supabase
    .from("entries")
    .select("id, title, content")
    .eq("id", entryId)
    .eq("user_id", userId)
    .single()

  if (!data) return null
  return { id: data.id, title: data.title, text: htmlToPlainText(data.content) }
}
