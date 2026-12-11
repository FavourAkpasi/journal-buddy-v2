import { redirect } from "next/navigation"

import { resolveAiPreferences } from "@/lib/ai-preferences"
import { readPreferences } from "@/lib/supabase/preferences"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

import { SettingsView } from "./settings-view"

const SettingsPage = async () => {
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    redirect("/login")
  }

  const { preferences } = await readPreferences(supabase, user.id)

  return <SettingsView aiPreferences={resolveAiPreferences(preferences)} />
}

export default SettingsPage
