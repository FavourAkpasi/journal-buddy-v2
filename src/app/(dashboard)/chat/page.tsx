import { redirect } from "next/navigation"

import { resolveAiPreferences } from "@/lib/ai-preferences"
import { readPreferences } from "@/lib/supabase/preferences"
import { createClient } from "@/lib/supabase/server"

import { ChatView } from "./chat-view"

const ChatPage = async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { preferences } = await readPreferences(supabase, user.id)
  const { aiName } = resolveAiPreferences(preferences)

  return <ChatView aiName={aiName} />
}

export default ChatPage
