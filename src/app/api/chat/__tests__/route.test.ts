// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { embed, generateText } from "ai"

import { createSupabaseMock } from "@tests/integration"

import { createClient } from "@/lib/supabase/server"

import { POST } from "../route"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("ai", () => ({ embed: vi.fn(), generateText: vi.fn() }))
vi.mock("@ai-sdk/google", () => ({
  google: Object.assign((id: string) => ({ modelId: id }), {
    textEmbeddingModel: (id: string) => ({ modelId: id }),
  }),
}))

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

const systemPrompt = () =>
  (vi.mocked(generateText).mock.calls[0][0] as { system: string }).system

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {})
    vi.mocked(embed).mockResolvedValue({ embedding: [0.1, 0.2] } as never)
    vi.mocked(generateText).mockResolvedValue({ text: "Sounds hard." } as never)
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
    expect(supabase.client.rpc).toHaveBeenCalledWith(
      "match_documents",
      expect.objectContaining({ match_count: 5, match_threshold: 0.5 })
    )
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

    expect(embed).not.toHaveBeenCalled()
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
    vi.mocked(embed).mockRejectedValue(new Error("embed down"))

    const res = await POST(chatRequest())

    expect(res.status).toBe(200)
    expect(systemPrompt()).toContain("No relevant past entries found.")
  })

  it("returns 500 when generation fails", async () => {
    useSupabase()
    vi.mocked(generateText).mockRejectedValue(new Error("model down"))

    const res = await POST(chatRequest())

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: "model down" })
  })
})
