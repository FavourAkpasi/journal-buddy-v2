import { redirect } from "next/navigation"
import { z } from "zod"

import { resolveAiPreferences } from "@/lib/ai-preferences"
import { readPreferences } from "@/lib/supabase/preferences"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { ChatView } from "./chat-view"
import { getChatEntry, getChatMessages } from "./data"

type SearchParam = string | string[] | undefined

type ChatPageProps = {
  searchParams: Promise<{ chatId?: SearchParam; entryId?: SearchParam }>
}

/** The param's value if it's a single UUID (chat and entry ids are UUIDs). */
const uuidParam = (value: SearchParam) => {
  const parsed = z.uuid().safeParse(value)
  return parsed.success ? parsed.data : undefined
}

const ChatPage = async ({ searchParams }: ChatPageProps) => {
  const [params, supabase, user] = await Promise.all([
    searchParams,
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    redirect("/login")
  }

  const chatId = uuidParam(params.chatId)
  const entryId = uuidParam(params.entryId)

  // A new chat: give it an id in the URL so a refresh reopens the same chat.
  if (!chatId) {
    const query = new URLSearchParams({ chatId: crypto.randomUUID() })
    if (entryId) query.set("entryId", entryId)
    redirect(`/chat?${query}`)
  }

  const [{ preferences }, messages, entry] = await Promise.all([
    readPreferences(supabase, user.id),
    getChatMessages(supabase, chatId),
    entryId ? getChatEntry(supabase, user.id, entryId) : null,
  ])
  const { aiName } = resolveAiPreferences(preferences)

  return (
    <ChatView
      // A different chat starts with fresh state.
      key={chatId}
      chatId={chatId}
      aiName={aiName}
      entry={entry}
      initialMessages={messages}
    />
  )
}

export default ChatPage
