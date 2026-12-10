import { describe, expect, it, vi } from "vitest"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { ChatView } from "../chat-view"
import ChatPage from "../page"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("../chat-view", () => ({ ChatView: vi.fn(() => null) }))

describe("ChatPage", () => {
  it.each([
    [{ ai_name: "Sage" }, "Sage"],
    [null, "JournalBuddy"],
  ])("passes the AI name from %j to the chat", async (preferences, aiName) => {
    const supabase = createSupabaseMock({
      tables: { profiles: { data: { preferences } } },
    })
    vi.mocked(createClient).mockResolvedValue(supabase.client as never)

    const page = await ChatPage()

    expect(page.type).toBe(ChatView)
    expect(page.props).toEqual({ aiName })
  })
})
