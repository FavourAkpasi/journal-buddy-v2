import { notFound } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

import { EntryView } from "./entry-view"

export const dynamic = "force-dynamic"

type EntryPageProps = { params: Promise<{ id: string }> }

const EntryPage = async ({ params }: EntryPageProps) => {
  const [{ id }, supabase] = await Promise.all([params, createClient()])
  const {
    data: { user },
  } = await supabase.auth.getUser()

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
