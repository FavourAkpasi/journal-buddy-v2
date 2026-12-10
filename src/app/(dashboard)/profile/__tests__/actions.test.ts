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

const savedProfile = (supabase: ReturnType<typeof useSupabase>) =>
  supabase.queriesFor("profiles")[0].argsOf("update")?.[0]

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
    expect(supabase.queriesFor("profiles")[0].argsOf("eq")).toEqual([
      "id",
      "user-1",
    ])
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
      expect(supabase.queriesFor("profiles")).toHaveLength(0)
    }
  )

  it("reports and returns a database error", async () => {
    useSupabase({
      tables: { profiles: { error: { code: "42501", message: "denied" } } },
    })

    expect(await updateProfile(profileForm({ fullName: "Ada" }))).toEqual({
      error: "denied",
    })
    expect(reportError).toHaveBeenCalledWith(
      { code: "42501", message: "denied" },
      { action: "profile.update" }
    )
  })
})
