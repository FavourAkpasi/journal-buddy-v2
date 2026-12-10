import * as Sentry from "@sentry/nextjs"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { reportError, toReportableError } from "../report-error"

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }))

describe("toReportableError", () => {
  it("keeps an Error's name, message and stack", () => {
    const error = new TypeError("Failed to fetch")

    const reportable = toReportableError(error)

    expect(reportable).toBeInstanceOf(Error)
    expect(reportable.name).toBe("TypeError")
    expect(reportable.message).toBe("Failed to fetch")
    expect(reportable.stack).toBe(error.stack)
  })

  it("drops the cause chain, which can quote model output", () => {
    const error = new Error("No object generated", {
      cause: new Error("Type validation failed: Value: {journal text}"),
    })

    expect(toReportableError(error).cause).toBeUndefined()
  })

  it("reduces a Supabase error to its code and message, dropping row details", () => {
    const reportable = toReportableError({
      code: "23514",
      message: 'new row violates check constraint "messages_role_check"',
      details: "Failing row contains (… secret journal text …)",
      hint: null,
    })

    expect(reportable.name).toBe("SupabaseError")
    expect(reportable.message).toBe(
      '23514: new row violates check constraint "messages_role_check"'
    )
    expect(JSON.stringify(reportable)).not.toContain("secret")
    expect(reportable.stack).not.toContain("secret")
  })

  it("handles a Supabase error without a code", () => {
    expect(toReportableError({ message: "db down" }).message).toBe("db down")
  })

  it.each([["a string"], [42], [null], [undefined]])(
    "wraps a non-error throw (%j) without its value",
    (thrown) => {
      const reportable = toReportableError(thrown)
      expect(reportable.message).toBe(`Non-error thrown: ${typeof thrown}`)
    }
  )
})

describe("reportError", () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureException).mockClear()
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("sends the sanitised error to Sentry tagged with the action", () => {
    reportError(
      { code: "42501", message: "permission denied", details: "row data" },
      { action: "chat.save_user_message", tags: { private: false } }
    )

    const [sent, hint] = vi.mocked(Sentry.captureException).mock.calls[0]
    expect((sent as Error).message).toBe("42501: permission denied")
    expect(hint).toEqual({
      tags: { action: "chat.save_user_message", private: false },
    })
  })

  it("logs one line with no row details", () => {
    reportError(
      { code: "42501", message: "permission denied", details: "row data" },
      { action: "entries.create" }
    )

    expect(console.error).toHaveBeenCalledWith(
      "[entries.create] SupabaseError: 42501: permission denied"
    )
    expect(vi.mocked(console.error).mock.calls.join()).not.toContain("row data")
  })
})
