// @vitest-environment node
import { createClient } from "@supabase/supabase-js"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { reportError } from "@/lib/report-error"
import { pingDatabase } from "@/lib/supabase/keep-alive"

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockReturnValue(supabase.client as never)
  return supabase
}

describe("pingDatabase", () => {
  beforeEach(() => vi.clearAllMocks())

  it("runs a head-only count on profiles without a session", async () => {
    const supabase = useSupabase({
      tables: { profiles: { data: null, error: null } },
    })

    await pingDatabase()

    expect(vi.mocked(createClient).mock.calls[0][2]).toEqual({
      auth: { persistSession: false, autoRefreshToken: false },
    })
    expect(supabase.queriesFor("profiles")[0].argsOf("select")).toEqual([
      "id",
      { count: "exact", head: true },
    ])
    expect(reportError).not.toHaveBeenCalled()
  })

  it("reports and throws when the query fails", async () => {
    const error = { code: "PGRST000", message: "connection refused" }
    useSupabase({ tables: { profiles: { data: null, error } } })

    await expect(pingDatabase()).rejects.toThrow("Keep-alive query failed")
    expect(reportError).toHaveBeenCalledWith(error, {
      action: "keep_alive.ping",
    })
  })
})
