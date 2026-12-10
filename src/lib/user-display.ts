// How a user's name is shown in the UI (sidebar avatar and name).
// `Array.from` splits by code point, so names starting with accented letters
// or emoji aren't cut in half.

const firstCharacter = (text: string) => Array.from(text)[0] ?? ""

const words = (name: string | null | undefined) =>
  name?.trim().split(/\s+/).filter(Boolean) ?? []

/** "ada lovelace" → "Ada lovelace". Only the first letter changes. */
export const capitalizeFirst = (name: string | null | undefined): string => {
  const trimmed = name?.trim() ?? ""
  const [first = "", ...rest] = Array.from(trimmed)
  return first.toLocaleUpperCase() + rest.join("")
}

/**
 * Avatar initials: first letter of the first two names, upper-cased.
 * "ada" → "A", "ada lovelace" → "AL", "Ada King Lovelace" → "AK".
 * With no name, uses the first letter of the email, then "?".
 */
export const getInitials = (
  fullName: string | null | undefined,
  email?: string | null
): string => {
  const names = words(fullName)
  if (names.length > 0) {
    return names
      .slice(0, 2)
      .map((name) => firstCharacter(name).toLocaleUpperCase())
      .join("")
  }
  return firstCharacter(email?.trim() ?? "").toLocaleUpperCase() || "?"
}
