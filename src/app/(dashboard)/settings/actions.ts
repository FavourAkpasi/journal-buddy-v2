"use server"

import { revalidatePath } from "next/cache"

import {
  aiPreferencesSchema,
  cleanAiName,
  type AiPreferences,
} from "@/lib/ai-preferences"
import { reportError } from "@/lib/report-error"
import { readPreferences } from "@/lib/supabase/preferences"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

const SAVE_ERROR = "Couldn't save your preferences. Please try again."

export const updateAiPreferences = async (input: AiPreferences) => {
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    return { error: "Not authenticated" }
  }

  const parsed = aiPreferencesSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { preferences, error: readError } = await readPreferences(
    supabase,
    user.id
  )
  if (readError) {
    reportError(readError, { action: "settings.read_preferences" })
    return { error: SAVE_ERROR }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      preferences: {
        ...preferences,
        ai_name: cleanAiName(parsed.data.aiName),
        proactive_mode: parsed.data.proactiveMode,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)

  if (error) {
    reportError(error, { action: "settings.update_ai_preferences" })
    return { error: SAVE_ERROR }
  }

  // The chat page reads the name on render.
  revalidatePath("/", "layout")
  return { success: "Preferences saved" }
}
