import * as z from "zod"

import { htmlToPlainText } from "@/lib/html-to-text"

// Shared by the new-entry and edit-entry forms.

export const MAX_TITLE_LENGTH = 200

/** True for an editor with nothing typed in it (`""`, `<p></p>`, only spaces…). */
export const isEmptyEntryHtml = (html: string) => !htmlToPlainText(html).trim()

export const entrySchema = z.object({
  title: z
    .string()
    .refine((title) => title.trim().length > 0, "Give your entry a title.")
    .refine(
      (title) => title.trim().length <= MAX_TITLE_LENGTH,
      `Keep the title under ${MAX_TITLE_LENGTH} characters.`
    ),
  content: z
    .string()
    .refine(
      (html) => !isEmptyEntryHtml(html),
      "Write something in your entry."
    ),
})

export type EntryFormValues = z.infer<typeof entrySchema>

/**
 * The FormData `createEntry` / `updateEntry` read. The plain text for the
 * embedding is derived from the HTML with the same function the server and the
 * re-embed backfill use, so every embedding is built from the same text.
 */
export const entryFormData = ({ title, content }: EntryFormValues) => {
  const formData = new FormData()
  formData.append("title", title.trim())
  formData.append("content", content)
  formData.append("plainText", htmlToPlainText(content))
  return formData
}
