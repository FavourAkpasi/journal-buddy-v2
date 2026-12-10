// Shared by the profile form (client) and updateProfile (server) so both
// enforce the same limits.

export const MAX_HOBBIES = 10
export const MAX_HOBBY_LENGTH = 40

/** Trim + collapse inner whitespace: " rock   climbing " → "rock climbing". */
export const normalizeHobby = (hobby: string) =>
  hobby.trim().replace(/\s+/g, " ")

const hasHobby = (hobbies: readonly string[], hobby: string) =>
  hobbies.some((h) => h.toLowerCase() === hobby.toLowerCase())

/** Why `hobby` can't be added to `hobbies`, or null if it can. */
export const hobbyError = (
  hobbies: readonly string[],
  hobby: string
): string | null => {
  const normalized = normalizeHobby(hobby)
  if (!normalized) return "Enter a hobby first."
  if (hobbies.length >= MAX_HOBBIES)
    return `You can add up to ${MAX_HOBBIES} hobbies.`
  if (normalized.length > MAX_HOBBY_LENGTH)
    return `Keep each hobby under ${MAX_HOBBY_LENGTH} characters.`
  if (hasHobby(hobbies, normalized)) return `"${normalized}" is already added.`
  return null
}

/** Server-side clean-up: normalise, drop blanks/duplicates/over-long ones, cap the count. */
export const sanitizeHobbies = (hobbies: readonly string[]): string[] => {
  const kept: string[] = []
  for (const hobby of hobbies.map(normalizeHobby)) {
    if (kept.length === MAX_HOBBIES) break
    if (!hobby || hobby.length > MAX_HOBBY_LENGTH) continue
    if (!hasHobby(kept, hobby)) kept.push(hobby)
  }
  return kept
}
