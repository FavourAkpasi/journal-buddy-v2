import * as Sentry from "@sentry/nextjs"

/**
 * Report an error we catch and recover from (so Next.js never sees it) to
 * Sentry, plus a one-line server/browser log.
 *
 * Journal content must never reach Sentry or logs. Supabase/Postgres errors are
 * plain objects whose `details` can echo the failing row ("Failing row
 * contains (… entry text …)"), so only their `code` and `message` are kept.
 * Errors keep their name, message and stack but lose their `cause` chain:
 * Sentry sends causes too, and AI SDK causes can quote model output
 * (`TypeValidationError: … Value: {…}`).
 */

type ErrorContext = {
  /** Where it happened, e.g. "chat.rag" — becomes the `action` tag. */
  action: string
  /** Extra low-cardinality, non-sensitive tags (ids, flags — never content). */
  tags?: Record<string, string | number | boolean | undefined>
}

type ErrorLike = { message?: unknown; code?: unknown }

const isErrorLike = (value: unknown): value is ErrorLike =>
  typeof value === "object" && value !== null && "message" in value

/** An `Error` that is safe to send — see the note at the top of the file. */
export const toReportableError = (error: unknown): Error => {
  if (error instanceof Error) {
    const reportable = new Error(error.message)
    reportable.name = error.name
    reportable.stack = error.stack
    return reportable
  }
  if (isErrorLike(error)) {
    const code = typeof error.code === "string" ? `${error.code}: ` : ""
    const reportable = new Error(`${code}${String(error.message)}`)
    reportable.name = "SupabaseError"
    return reportable
  }
  return new Error(`Non-error thrown: ${typeof error}`)
}

export const reportError = (error: unknown, { action, tags }: ErrorContext) => {
  const reportable = toReportableError(error)
  console.error(`[${action}] ${reportable.name}: ${reportable.message}`)
  Sentry.captureException(reportable, { tags: { action, ...tags } })
}
