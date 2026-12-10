import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import SettingsPage from "../page"
import { SettingsView } from "../settings-view"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("../settings-view", () => ({ SettingsView: vi.fn(() => null) }))

describe("SettingsPage", () => {
  it("passes the saved AI preferences to the view", async () => {
    const supabase = createSupabaseMock({
      tables: {
        profiles: {
          data: { preferences: { ai_name: "Sage", proactive_mode: false } },
        },
      },
    })
    vi.mocked(createClient).mockResolvedValue(supabase.client as never)

    const page = await SettingsPage()

    expect(page.type).toBe(SettingsView)
    expect(page.props).toEqual({
      aiPreferences: { aiName: "Sage", proactiveMode: false },
    })
  })
})
