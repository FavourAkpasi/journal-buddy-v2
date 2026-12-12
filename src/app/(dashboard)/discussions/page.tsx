import { redirect } from "next/navigation"

import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { getAllChats } from "./actions"
import { DiscussionsClient } from "./discussions-view"

const DiscussionsPage = async () => {
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    redirect("/login")
  }

  const [chats, { data: entries }] = await Promise.all([
    getAllChats(),
    // The entries the new-chat dialog offers to discuss.
    supabase
      .from("entries")
      .select("id, title, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ])

  return <DiscussionsClient chats={chats} entries={entries ?? []} />
}

export default DiscussionsPage
