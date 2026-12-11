import { notFound } from "next/navigation"

import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { EntryView } from "./entry-view"

export const dynamic = "force-dynamic"

type EntryPageProps = { params: Promise<{ id: string }> }

const EntryPage = async ({ params }: EntryPageProps) => {
  const [{ id }, supabase, user] = await Promise.all([
    params,
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    notFound()
  }

  const { data: entry } = await supabase
    .from("entries")
    .select("id, title, content, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single()

  if (!entry) {
    notFound()
  }

  return <EntryView entry={entry} />
}

export default EntryPage
