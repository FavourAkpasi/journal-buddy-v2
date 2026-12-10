/**
 * Converts the Tiptap editor's stored HTML into plain text, approximating
 * `editor.getText()` (blocks separated by a blank line). Used when the editor's
 * own plain text isn't available — e.g. an entry saved without touching the
 * editor, or the embedding backfill.
 *
 * Keep this module free of `@/` imports: `scripts/reembed-entries.ts` loads it
 * directly with Node.
 */

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
}

const decodeEntities = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x"
      const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10)
      return Number.isNaN(code) ? match : String.fromCodePoint(code)
    }
    return ENTITIES[entity.toLowerCase()] ?? match
  })

const BLOCK_TAGS =
  "p|div|h[1-6]|li|ul|ol|blockquote|pre|hr|table|tr|section|article"

export const htmlToPlainText = (html: string) =>
  decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(new RegExp(`</?(${BLOCK_TAGS})(\\s[^>]*)?>`, "gi"), "\n\n")
      .replace(/<[^>]+>/g, "")
  )
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
