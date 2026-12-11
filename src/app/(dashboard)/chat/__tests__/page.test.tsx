import { beforeEach, describe, expect, it, vi } from "vitest"
import { redirect } from "next/navigation"

import { createSupabaseMock, type MockQuery } from "@tests/integration"

import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { ChatView } from "../chat-view"
import ChatPage from "../page"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  }),
}))
vi.mock("../chat-view", () => ({ ChatView: vi.fn(() => null) }))

const CHAT_ID = "c0ffee00-0000-4000-8000-000000000001"
const ENTRY_ID = "e0e0e0e0-0000-4000-8000-000000000002"

type Tables = Parameters<typeof createSupabaseMock>[0]

const renderPage = (
  params: Record<string, string | string[]>,
  options: Tables = {}
) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return { supabase, page: ChatPage({ searchParams: Promise.resolve(params) }) }
}

const redirectedTo = () => {
  const [url] = vi.mocked(redirect).mock.calls[0]
  return new URL(url, "http://x")
}

describe("ChatPage", () => {
  beforeEach(() => {
    vi.mocked(redirect).mockClear()
  })

  it("sends a signed-out user to login", async () => {
    const { page } = renderPage({ chatId: CHAT_ID }, { user: null })

    await expect(page).rejects.toThrow("NEXT_REDIRECT /login")
  })

  it("gives a new chat an id in the URL, keeping the entry", async () => {
    const { page } = renderPage({ entryId: ENTRY_ID })

    await expect(page).rejects.toThrow("NEXT_REDIRECT")
    const url = redirectedTo()
    expect(url.pathname).toBe("/chat")
    expect(url.searchParams.get("entryId")).toBe(ENTRY_ID)
    expect(url.searchParams.get("chatId")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    )
  })

  it.each([["not-a-uuid"], [[CHAT_ID, CHAT_ID]]])(
    "replaces an invalid chat id (%j) with a new one",
    async (chatId) => {
      const { page } = renderPage({ chatId })

      await expect(page).rejects.toThrow("NEXT_REDIRECT")
      expect(redirectedTo().searchParams.get("chatId")).not.toBe(chatId)
      expect(redirectedTo().searchParams.has("entryId")).toBe(false)
    }
  )

  it("loads the chat's messages and the AI name", async () => {
    const messages = [{ id: "m1", role: "user", content: "Hi" }]
    const { page, supabase } = renderPage(
      { chatId: CHAT_ID },
      {
        tables: {
          profiles: { data: { preferences: { ai_name: "Sage" } } },
          messages: { data: messages },
        },
      }
    )

    const element = await page

    expect(element.type).toBe(ChatView)
    expect(element.key).toBe(CHAT_ID)
    expect(element.props).toEqual({
      chatId: CHAT_ID,
      aiName: "Sage",
      entry: null,
      initialMessages: messages,
    })
    expect(supabase.queriesFor("messages")[0].argsOf("eq")).toEqual([
      "chat_id",
      CHAT_ID,
    ])
    expect(supabase.queriesFor("entries")).toHaveLength(0)
  })

  it("falls back to the default AI name", async () => {
    const { page } = renderPage({ chatId: CHAT_ID })

    expect((await page).props.aiName).toBe("JournalBuddy")
  })

  it("loads the user's entry as plain text", async () => {
    const { page, supabase } = renderPage(
      { chatId: CHAT_ID, entryId: ENTRY_ID },
      {
        tables: {
          entries: {
            data: {
              id: ENTRY_ID,
              title: "Big news",
              content: "<p>Got the <strong>job</strong></p><p>Today!</p>",
            },
          },
        },
      }
    )

    expect((await page).props.entry).toEqual({
      id: ENTRY_ID,
      title: "Big news",
      text: "Got the job\n\nToday!",
    })
    const entryQuery = supabase.queriesFor("entries")[0] as MockQuery
    expect(entryQuery.calls).toContainEqual({
      method: "eq",
      args: ["user_id", "user-1"],
    })
  })

  it("passes no entry when it isn't the user's", async () => {
    const { page } = renderPage({ chatId: CHAT_ID, entryId: ENTRY_ID })

    expect((await page).props.entry).toBeNull()
  })

  it("reports a failure to load messages and opens the chat empty", async () => {
    const error = { code: "42501", message: "denied" }
    const { page } = renderPage(
      { chatId: CHAT_ID },
      { tables: { messages: { data: null, error } } }
    )

    expect((await page).props.initialMessages).toEqual([])
    expect(reportError).toHaveBeenCalledWith(error, {
      action: "chat.load_messages",
    })
  })
})
