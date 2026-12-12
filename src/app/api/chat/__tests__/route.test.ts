// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { generateText } from "ai"

import { createSupabaseMock } from "@tests/integration"

import { embedQuery } from "@/lib/ai/embeddings"
import { reportError } from "@/lib/report-error"
import { createClient } from "@/lib/supabase/server"

import { POST } from "../route"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("ai", () => ({ generateText: vi.fn() }))
vi.mock("@/lib/ai/embeddings", () => ({ embedQuery: vi.fn() }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({ google: (id: string) => ({ modelId: id }) }))

type ChatBody = {
  message: { content: string }
  chatId: string
  entryId?: string
  isPrivate?: boolean
}

const chatRequest = (body: Partial<ChatBody> = {}) =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    body: JSON.stringify({
      message: { content: "How have I been feeling?" },
      chatId: "chat-1",
      isPrivate: false,
      ...body,
    }),
  })

const useSupabase = (options?: Parameters<typeof createSupabaseMock>[0]) => {
  const supabase = createSupabaseMock(options)
  vi.mocked(createClient).mockResolvedValue(supabase.client as never)
  return supabase
}

const generateCall = () =>
  vi.mocked(generateText).mock.calls[0][0] as unknown as {
    instructions: string
    prompt: string
    telemetry: object
  }

const systemPrompt = () => generateCall().instructions

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.mocked(reportError).mockClear()
    vi.mocked(embedQuery).mockResolvedValue([0.1, 0.2])
    vi.mocked(generateText).mockResolvedValue({ text: "Sounds hard." } as never)
  })

  it("sends the system prompt as instructions and never records content", async () => {
    useSupabase()

    await POST(chatRequest())

    expect(generateCall().prompt).toBe("How have I been feeling?")
    expect(systemPrompt()).toEqual(expect.any(String))
    expect(generateCall().telemetry).toEqual({
      recordInputs: false,
      recordOutputs: false,
    })
  })

  it("returns 401 for signed-out users", async () => {
    useSupabase({ user: null })

    const res = await POST(chatRequest())

    expect(res.status).toBe(401)
    expect(generateText).not.toHaveBeenCalled()
  })

  it("answers with RAG context and saves both messages", async () => {
    const supabase = useSupabase({
      rpc: {
        match_documents: {
          data: [{ title: "Rainy Tuesday", content: "Felt low." }],
        },
      },
    })

    const res = await POST(chatRequest())
    const body = await res.json()

    expect(body.assistantMessage).toMatchObject({
      role: "assistant",
      content: "Sounds hard.",
    })
    expect(embedQuery).toHaveBeenCalledWith("How have I been feeling?")
    expect(supabase.client.rpc).toHaveBeenCalledWith("match_documents", {
      query_embedding: [0.1, 0.2],
      match_count: 5,
      match_threshold: 0.5,
    })
    expect(systemPrompt()).toContain("Title: Rainy Tuesday")

    const saved = supabase
      .queriesFor("messages")
      .map((q) => q.argsOf("insert")?.[0])
    expect(saved).toEqual([
      { chat_id: "chat-1", role: "user", content: "How have I been feeling?" },
      { chat_id: "chat-1", role: "assistant", content: "Sounds hard." },
    ])
  })

  it("uses the given entry as context instead of searching", async () => {
    useSupabase({
      tables: {
        entries: { data: { title: "Big news", content: "Got the job" } },
      },
    })

    await POST(chatRequest({ entryId: "e1" }))

    expect(embedQuery).not.toHaveBeenCalled()
    expect(systemPrompt()).toContain("Title: Big news")
  })

  it("never persists anything in private mode", async () => {
    const supabase = useSupabase()

    const res = await POST(chatRequest({ isPrivate: true }))

    expect(res.status).toBe(200)
    expect(supabase.queriesFor("chats")).toHaveLength(0)
    expect(supabase.queriesFor("messages")).toHaveLength(0)
  })

  it("still answers when the RAG search fails", async () => {
    useSupabase()
    vi.mocked(embedQuery).mockRejectedValue(new Error("embed down"))

    const res = await POST(chatRequest())

    expect(res.status).toBe(200)
    expect(systemPrompt()).toContain("No relevant past entries found.")
    expect(reportError).toHaveBeenCalledWith(new Error("embed down"), {
      action: "chat.rag",
    })
  })

  it("reports a failed message save but still answers", async () => {
    useSupabase({
      tables: { messages: { error: { code: "42501", message: "denied" } } },
    })

    const res = await POST(chatRequest())

    expect(res.status).toBe(200)
    expect(reportError).toHaveBeenCalledWith(
      { code: "42501", message: "denied" },
      { action: "chat.save_user_message" }
    )
    expect(reportError).toHaveBeenCalledWith(
      { code: "42501", message: "denied" },
      { action: "chat.save_assistant_message" }
    )
  })

  it("doesn't report the duplicate-chat insert after the first message", async () => {
    useSupabase({
      tables: { chats: { error: { code: "23505", message: "duplicate" } } },
    })

    await POST(chatRequest())

    expect(reportError).not.toHaveBeenCalled()
  })

  it("introduces itself with the user's name for the AI", async () => {
    const supabase = useSupabase({
      tables: {
        profiles: {
          data: { preferences: { ai_name: "Sage", proactive_mode: false } },
        },
      },
    })

    await POST(chatRequest())

    expect(systemPrompt()).toMatch(/^You are Sage, /)
    expect(systemPrompt()).toContain("Don't suggest new topics")
    expect(supabase.queriesFor("profiles")[0].argsOf("eq")).toEqual([
      "id",
      "user-1",
    ])
  })

  it("falls back to JournalBuddy if the preferences can't be read", async () => {
    useSupabase({
      tables: { profiles: { error: { message: "timeout" } } },
    })

    const res = await POST(chatRequest())

    expect(res.status).toBe(200)
    expect(systemPrompt()).toMatch(/^You are JournalBuddy, /)
    expect(reportError).toHaveBeenCalledWith(
      { message: "timeout" },
      { action: "chat.read_preferences" }
    )
  })

  it("returns 500 when generation fails", async () => {
    useSupabase()
    vi.mocked(generateText).mockRejectedValue(new Error("model down"))

    const res = await POST(chatRequest())

    expect(res.status).toBe(500)
    // Internal error details stay out of the response; they go to Sentry.
    expect(await res.json()).toEqual({
      error: "JournalBuddy couldn't reply right now. Please try again.",
    })
    expect(reportError).toHaveBeenCalledWith(new Error("model down"), {
      action: "chat.generate",
    })
  })
})
