"use server"

import { revalidatePath } from "next/cache"

import { sanitizeHobbies } from "@/lib/hobbies"
import { reportError } from "@/lib/report-error"
import { readPreferences } from "@/lib/supabase/preferences"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"

const MIN_AGE = 1
const MAX_AGE = 120

/** "" → null; a whole number in range → it; anything else → undefined (invalid). */
const parseAge = (value: FormDataEntryValue | null) => {
  const text = typeof value === "string" ? value.trim() : ""
  if (!text) return null
  const age = Number(text)
  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return undefined
  return age
}

export const updateProfile = async (formData: FormData) => {
  const [supabase, user] = await Promise.all([createClient(), getAuthUser()])

  if (!user) {
    return { error: "Not authenticated" }
  }

  const fullName = ((formData.get("fullName") as string | null) ?? "").trim()
  const age = parseAge(formData.get("age"))
  // One `hobbies` field per hobby (the form's hidden inputs).
  const hobbies = sanitizeHobbies(
    formData.getAll("hobbies").filter((h): h is string => typeof h === "string")
  )

  if (age === undefined) {
    return {
      error: `Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}.`,
    }
  }

  // Merge, so the AI preferences saved from Settings are kept.
  const { preferences, error: readError } = await readPreferences(
    supabase,
    user.id
  )
  if (readError) {
    reportError(readError, { action: "profile.read_preferences" })
    return { error: "Couldn't load your profile. Please try again." }
  }

  // The sidebar reads the name from the auth user's metadata, via the access
  // token (getAuthUser). A token only carries new metadata once it's reissued,
  // so refresh the session: the re-render below then sees the new name.
  const { error: metadataError } = await supabase.auth.updateUser({
    data: { full_name: fullName },
  })
  if (metadataError) {
    reportError(metadataError, { action: "profile.update_metadata" })
  } else {
    const { error: refreshError } = await supabase.auth.refreshSession()
    if (refreshError) {
      reportError(refreshError, { action: "profile.refresh_session" })
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      preferences: { ...preferences, age, hobbies },
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)

  if (error) {
    reportError(error, { action: "profile.update" })
    return { error: error.message }
  }

  // The whole dashboard layout, so the sidebar picks up a new name.
  revalidatePath("/", "layout")
  return { success: "Profile updated successfully" }
}
