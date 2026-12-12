// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"

import { createSupabaseMock, formDataOf } from "@tests/integration"

import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { updateProfile } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

const profileForm = (
  fields: Record<string, string>,
  hobbies: string[] = []
) => {
  const formData = formDataOf(fields)
  hobbies.forEach((hobby) => formData.append("hobbies", hobby))
  return formData
}

const profileUpdate = (supabase: ReturnType<typeof useSupabase>) =>
  supabase.queriesFor("profiles").find((q) => q.argsOf("update"))

const savedProfile = (supabase: ReturnType<typeof useSupabase>) =>
  profileUpdate(supabase)?.argsOf("update")?.[0]

describe("updateProfile", () => {
  beforeEach(() => {
    vi.mocked(reportError).mockClear()
  })

  it("rejects signed-out users", async () => {
    useSupabase({ user: null })

    expect(await updateProfile(profileForm({ fullName: "Ada" }))).toEqual({
      error: "Not authenticated",
    })
  })

  it("saves the name, age and the list of hobbies", async () => {
    const supabase = useSupabase()

    const result = await updateProfile(
      profileForm({ fullName: " Ada Lovelace ", age: "36" }, [
        "Maths",
        " poetry ",
        "maths",
      ])
    )

    expect(result).toEqual({ success: "Profile updated successfully" })
    expect(savedProfile(supabase)).toMatchObject({
      full_name: "Ada Lovelace",
      preferences: { age: 36, hobbies: ["Maths", "poetry"] },
    })
    expect(profileUpdate(supabase)?.argsOf("eq")).toEqual(["id", "user-1"])
    expect(supabase.client.auth.updateUser).toHaveBeenCalledWith({
      data: { full_name: "Ada Lovelace" },
    })
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
  })

  it("stores a blank age as null and no hobbies as []", async () => {
    const supabase = useSupabase()

    await updateProfile(profileForm({ fullName: "Ada", age: "" }))

    expect(savedProfile(supabase)).toMatchObject({
      preferences: { age: null, hobbies: [] },
    })
  })

  it.each(["0", "121", "2.5", "abc"])(
    "rejects the age %j without saving",
    async (age) => {
      const supabase = useSupabase()

      expect(
        await updateProfile(profileForm({ fullName: "Ada", age }))
      ).toEqual({ error: "Age must be a whole number from 1 to 120." })
      expect(profileUpdate(supabase)).toBeUndefined()
    }
  )

  it("keeps the AI preferences saved from Settings", async () => {
    const supabase = useSupabase({
      tables: {
        profiles: {
          data: {
            preferences: { ai_name: "Sage", proactive_mode: false, age: 30 },
          },
        },
      },
    })

    await updateProfile(profileForm({ fullName: "Ada", age: "36" }, ["Chess"]))

    expect(savedProfile(supabase)).toMatchObject({
      preferences: {
        ai_name: "Sage",
        proactive_mode: false,
        age: 36,
        hobbies: ["Chess"],
      },
    })
  })

  it("doesn't save when the current preferences can't be read", async () => {
    const supabase = useSupabase({
      tables: { profiles: { error: { code: "PGRST116", message: "no rows" } } },
    })

    expect(await updateProfile(profileForm({ fullName: "Ada" }))).toEqual({
      error: "Couldn't load your profile. Please try again.",
    })
    expect(profileUpdate(supabase)).toBeUndefined()
    expect(reportError).toHaveBeenCalledWith(
      { code: "PGRST116", message: "no rows" },
      { action: "profile.read_preferences" }
    )
  })

  it("reports and returns a database error", async () => {
    useSupabase({
      tables: {
        // The read succeeds; the update fails.
        profiles: (query) =>
          query.argsOf("update")
            ? { error: { code: "42501", message: "denied" } }
            : { data: { preferences: {} } },
      },
    })

    expect(await updateProfile(profileForm({ fullName: "Ada" }))).toEqual({
      error: "denied",
    })
    expect(reportError).toHaveBeenCalledWith(
      { code: "42501", message: "denied" },
      { action: "profile.update" }
    )
  })

  describe("the sidebar name", () => {
    it("refreshes the session after saving the name, so the token carries it", async () => {
      const supabase = useSupabase()

      await updateProfile(profileForm({ fullName: "Ada" }))

      expect(supabase.client.auth.updateUser).toHaveBeenCalledWith({
        data: { full_name: "Ada" },
      })
      expect(supabase.client.auth.refreshSession).toHaveBeenCalledTimes(1)
      expect(
        supabase.client.auth.updateUser.mock.invocationCallOrder[0]
      ).toBeLessThan(
        supabase.client.auth.refreshSession.mock.invocationCallOrder[0]
      )
    })

    it("doesn't refresh when the name couldn't be saved", async () => {
      const supabase = useSupabase()
      const error = { name: "AuthApiError", message: "boom" }
      supabase.client.auth.updateUser.mockResolvedValueOnce({
        data: {},
        error,
      } as never)

      await updateProfile(profileForm({ fullName: "Ada" }))

      expect(reportError).toHaveBeenCalledWith(error, {
        action: "profile.update_metadata",
      })
      expect(supabase.client.auth.refreshSession).not.toHaveBeenCalled()
    })

    it("reports a failed refresh but still saves the profile", async () => {
      const supabase = useSupabase()
      const error = { name: "AuthApiError", message: "refresh failed" }
      supabase.client.auth.refreshSession.mockResolvedValueOnce({
        data: { session: null, user: null },
        error,
      } as never)

      const result = await updateProfile(profileForm({ fullName: "Ada" }))

      expect(reportError).toHaveBeenCalledWith(error, {
        action: "profile.refresh_session",
      })
      expect(result).toEqual({ success: "Profile updated successfully" })
    })
  })
})
