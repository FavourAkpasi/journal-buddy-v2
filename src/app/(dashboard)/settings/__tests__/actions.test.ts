// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"

import { createSupabaseMock, type MockQuery } from "@tests/integration"

import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { updateAiPreferences } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

const profileUpdate = (supabase: ReturnType<typeof useSupabase>) =>
  supabase.queriesFor("profiles").find((q: MockQuery) => q.argsOf("update"))

describe("updateAiPreferences", () => {
  beforeEach(() => {
    vi.mocked(reportError).mockClear()
  })

  it("rejects signed-out users", async () => {
    useSupabase({ user: null })

    expect(
      await updateAiPreferences({ aiName: "Sage", proactiveMode: true })
    ).toEqual({ error: "Not authenticated" })
  })

  it("merges the cleaned name and mode into the user's preferences", async () => {
    const supabase = useSupabase({
      tables: {
        profiles: { data: { preferences: { age: 30, hobbies: ["Chess"] } } },
      },
    })

    const result = await updateAiPreferences({
      aiName: "  Sage   Bot ",
      proactiveMode: false,
    })

    expect(result).toEqual({ success: "Preferences saved" })
    const update = profileUpdate(supabase)
    expect(update?.argsOf("update")?.[0]).toMatchObject({
      preferences: {
        age: 30,
        hobbies: ["Chess"],
        ai_name: "Sage Bot",
        proactive_mode: false,
      },
    })
    expect(update?.argsOf("eq")).toEqual(["id", "user-1"])
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
  })

  it("re-validates on the server", async () => {
    const supabase = useSupabase()

    expect(
      await updateAiPreferences({ aiName: "<b>Hi</b>", proactiveMode: true })
    ).toEqual({
      error: "Use letters, numbers, spaces, dots, apostrophes or hyphens.",
    })
    expect(supabase.queriesFor("profiles")).toHaveLength(0)
  })

  it("doesn't save when the current preferences can't be read", async () => {
    const supabase = useSupabase({
      tables: { profiles: { error: { message: "no rows" } } },
    })

    expect(
      await updateAiPreferences({ aiName: "Sage", proactiveMode: true })
    ).toEqual({ error: "Couldn't save your preferences. Please try again." })
    expect(profileUpdate(supabase)).toBeUndefined()
    expect(reportError).toHaveBeenCalledWith(
      { message: "no rows" },
      { action: "settings.read_preferences" }
    )
  })

  it("reports a failed update", async () => {
    useSupabase({
      tables: {
        profiles: (query) =>
          query.argsOf("update")
            ? { error: { code: "42501", message: "denied" } }
            : { data: { preferences: {} } },
      },
    })

    expect(
      await updateAiPreferences({ aiName: "Sage", proactiveMode: true })
    ).toEqual({ error: "Couldn't save your preferences. Please try again." })
    expect(reportError).toHaveBeenCalledWith(
      { code: "42501", message: "denied" },
      { action: "settings.update_ai_preferences" }
    )
  })
})
