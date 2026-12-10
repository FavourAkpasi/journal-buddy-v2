// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { generateObject } from "ai"

import { createSupabaseMock } from "@tests/integration"

import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { generateInspirations } from "../actions"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("ai", () => ({ generateObject: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({ google: (id: string) => ({ modelId: id }) }))

const prompts = [
  { title: "One", description: "d1" },
  { title: "Two", description: "d2" },
  { title: "Three", description: "d3" },
]

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

describe("generateInspirations", () => {
  beforeEach(() => {
    vi.mocked(reportError).mockClear()
    vi.mocked(generateObject).mockResolvedValue({
      object: { prompts },
    } as never)
  })

  it("rejects signed-out users", async () => {
    useSupabase({ user: null })
    expect(await generateInspirations()).toEqual({ error: "Not authenticated" })
  })

  it("personalises prompts with the profile and recent entry titles", async () => {
    useSupabase({
      tables: {
        profiles: {
          data: {
            full_name: "Ada",
            preferences: { age: 30, hobbies: ["chess"] },
          },
        },
        entries: { data: [{ title: "Rainy Tuesday" }] },
      },
    })

    expect(await generateInspirations()).toEqual({ prompts })

    const { prompt } = vi.mocked(generateObject).mock.calls[0][0] as {
      prompt: string
    }
    expect(prompt).toContain("Name: Ada")
    expect(prompt).toContain("Hobbies: chess")
    expect(prompt).toContain("- Rainy Tuesday")
  })

  it("returns an error when generation fails", async () => {
    useSupabase()
    vi.mocked(generateObject).mockRejectedValue(new Error("boom"))

    expect(await generateInspirations()).toEqual({
      error: "Failed to generate inspirations",
    })
    expect(reportError).toHaveBeenCalledWith(new Error("boom"), {
      action: "inspirations.generate",
    })
  })
})
