import sanitizeHtml from "sanitize-html"

// Entry HTML comes from the Tiptap editor in the browser, so the database
// holds whatever was POSTed — it is user input, not trusted markup. Anything
// that renders it as HTML must run it through this first.
//
// The allowlist is what StarterKit (src/components/editor.tsx) produces. Add
// to it when you add an editor extension that emits new tags or attributes.

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "ul",
    "ol",
    "li",
    "pre",
    "code",
    "hr",
    "strong",
    "b",
    "em",
    "i",
    "s",
    "u",
    "a",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    ol: ["start"],
    code: ["class"],
  },
  allowedClasses: { code: [/^language-[\w-]+$/] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  // Links leave the app without handing it the opener or the referrer.
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      target: "_blank",
      rel: "noopener noreferrer nofollow",
    }),
  },
}

/** Entry HTML with everything outside the editor's own markup removed. */
export const sanitizeEntryHtml = (html: string) => sanitizeHtml(html, OPTIONS)
