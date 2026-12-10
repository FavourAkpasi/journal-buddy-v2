import type { createClient } from "@/lib/supabase/server"
import type { ProfilePreferences } from "@/types/database"

type ServerClient = Awaited<ReturnType<typeof createClient>>

/**
 * The user's current `profiles.preferences`. Profile details and AI
 * preferences are saved by different forms into the same jsonb column, so each
 * save merges into what's there instead of overwriting the other's keys.
 */
export const readPreferences = async (
  supabase: ServerClient,
  userId: string
): Promise<{ preferences: ProfilePreferences; error: unknown }> => {
  const { data, error } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", userId)
    .single()
  return {
    preferences: (data?.preferences as ProfilePreferences | null) ?? {},
    error,
  }
}
