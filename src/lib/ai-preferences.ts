import * as z from "zod"

import type { ProfilePreferences } from "@/types/database"

// The user's AI companion settings, stored in `profiles.preferences`
// (`ai_name`, `proactive_mode`). Shared by the settings form, the server
// action, the chat page and the chat route.

export const DEFAULT_AI_NAME = "JournalBuddy"
export const MAX_AI_NAME_LENGTH = 40

// Letters (any language), numbers, spaces and . ' - — the name goes into the
// system prompt, so no quotes, newlines or markup.
const AI_NAME_PATTERN = /^[\p{L}\p{N} .'-]+$/u

/** Collapse whitespace and trim: "  Sage   Bot " → "Sage Bot". */
export const cleanAiName = (name: string) => name.replace(/\s+/g, " ").trim()

export const aiPreferencesSchema = z.object({
  aiName: z
    .string()
    .refine(
      (name) => cleanAiName(name).length > 0,
      "Give your companion a name."
    )
    .refine(
      (name) => cleanAiName(name).length <= MAX_AI_NAME_LENGTH,
      `Keep the name under ${MAX_AI_NAME_LENGTH} characters.`
    )
    .refine(
      (name) => !cleanAiName(name) || AI_NAME_PATTERN.test(cleanAiName(name)),
      "Use letters, numbers, spaces, dots, apostrophes or hyphens."
    ),
  proactiveMode: z.boolean(),
})

export type AiPreferences = z.infer<typeof aiPreferencesSchema>

/** The stored preferences with defaults filled in (and a bad stored name ignored). */
export const resolveAiPreferences = (
  preferences: ProfilePreferences | null | undefined
): AiPreferences => {
  const stored = { aiName: preferences?.ai_name ?? "", proactiveMode: true }
  const nameIsValid = aiPreferencesSchema.shape.aiName.safeParse(
    stored.aiName
  ).success
  return {
    aiName: nameIsValid ? cleanAiName(stored.aiName) : DEFAULT_AI_NAME,
    proactiveMode: preferences?.proactive_mode ?? true,
  }
}
