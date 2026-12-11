import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"

type MarkdownProps = {
  children: string
  className?: string
}

// The AI's replies are model output, and the model reads journal text that
// could carry instructions, so treat them as untrusted:
// - react-markdown builds React elements and never renders raw HTML;
// - its default `urlTransform` drops `javascript:`/`data:` and other unsafe
//   link targets;
// - images render as their alt text, never as <img>: an image URL loads
//   without a click and could leak data in its query string.
const COMPONENTS: Components = {
  img: ({ alt }) => (alt ? <span>{alt}</span> : null),
  a: ({ href, title, children }) => (
    <a
      href={href}
      title={title}
      target="_blank"
      rel="noopener noreferrer nofollow"
    >
      {children}
    </a>
  ),
}

/** Renders model-written Markdown (GitHub-flavoured) with the prose styles. */
export const Markdown = ({ children, className }: MarkdownProps) => (
  <div
    className={cn(
      "prose prose-sm max-w-none break-words dark:prose-invert",
      className
    )}
  >
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
      {children}
    </ReactMarkdown>
  </div>
)
