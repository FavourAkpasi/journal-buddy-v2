import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import { renderWithProviders, screen, waitFor } from "@tests/integration"

import { reportError } from "@/lib/report-error"

import { getChatMessages, getEntryById } from "../actions"
import { ChatView } from "../chat-view"

// Next.js returns the same router object on every render; mirror that so the
// page's effect (which depends on it) doesn't re-run each render.
const navigation = vi.hoisted(() => {
  const replace = vi.fn()
  return {
    params: new URLSearchParams(),
    replace,
    router: { replace, push: vi.fn() },
  }
})

vi.mock("next/navigation", () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => navigation.router,
}))
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))
vi.mock("../actions", () => ({
  getChatMessages: vi.fn(),
  getEntryById: vi.fn(),
}))

const fetchMock = vi.fn()

const postedBodies = () =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body as string))

describe("ChatView", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        assistantMessage: { id: "a1", role: "assistant", content: "Hi there" },
      }),
    })
    vi.mocked(getChatMessages).mockResolvedValue([])
    vi.mocked(getEntryById).mockResolvedValue(null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("adds a new chat id to the URL on first visit, without loading", () => {
    navigation.params = new URLSearchParams("entryId=e1")

    renderWithProviders(<ChatView aiName="Sage" />)

    expect(navigation.replace).toHaveBeenCalledTimes(1)
    const url = new URL(navigation.replace.mock.calls[0][0], "http://x")
    expect(url.pathname).toBe("/chat")
    expect(url.searchParams.get("entryId")).toBe("e1")
    expect(url.searchParams.get("chatId")).toMatch(/^[0-9a-f-]{36}$/)
    expect(getChatMessages).not.toHaveBeenCalled()
  })

  it("loads and shows an existing chat's messages", async () => {
    navigation.params = new URLSearchParams("chatId=c1")
    vi.mocked(getChatMessages).mockResolvedValue([
      { id: "m1", role: "user", content: "Rough day" },
      { id: "m2", role: "assistant", content: "Want to talk about it?" },
    ])

    renderWithProviders(<ChatView aiName="Sage" />)

    expect(await screen.findByText("Rough day")).toBeVisible()
    expect(screen.getByText("Want to talk about it?")).toBeVisible()
    expect(getChatMessages).toHaveBeenCalledWith("c1")
    expect(navigation.replace).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("opens a new chat about an entry by greeting the AI with the chat id", async () => {
    navigation.params = new URLSearchParams("chatId=c2&entryId=e1")
    vi.mocked(getEntryById).mockResolvedValue({
      id: "e1",
      title: "Big news",
      content: "Got the job",
    })

    renderWithProviders(<ChatView aiName="Sage" />)

    expect(await screen.findByText("Got the job")).toBeVisible()
    expect(screen.getByText("Big news")).toBeVisible()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({
      chatId: "c2",
      entryId: "e1",
      isPrivate: false,
      message: {
        role: "user",
        content: 'I want to talk about my journal entry titled "Big news"',
      },
    })
    expect(await screen.findByText("Hi there")).toBeVisible()
  })

  it("sends typed messages with the chat id from the URL", async () => {
    navigation.params = new URLSearchParams("chatId=c3")

    const { user } = renderWithProviders(<ChatView aiName="Sage" />)

    await user.type(
      await screen.findByPlaceholderText("Type your message..."),
      "Feeling better"
    )
    await user.click(screen.getByRole("button", { name: "Send" }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({
      chatId: "c3",
      message: { content: "Feeling better" },
    })
  })

  it("sends on Enter and clears the input", async () => {
    navigation.params = new URLSearchParams("chatId=c5")
    const { user } = renderWithProviders(<ChatView aiName="Sage" />)
    const input = await screen.findByLabelText("Message")

    await user.type(input, "Hello{Enter}")

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({ message: { content: "Hello" } })
    expect(input).toHaveValue("")
  })

  it("doesn't send a blank message", async () => {
    navigation.params = new URLSearchParams("chatId=c6")
    const { user } = renderWithProviders(<ChatView aiName="Sage" />)

    await user.type(await screen.findByLabelText("Message"), "   {Enter}")

    expect(fetchMock).not.toHaveBeenCalled()
  })

  describe("when a reply fails", () => {
    const sendMessage = async () => {
      navigation.params = new URLSearchParams("chatId=c4")
      const { user } = renderWithProviders(<ChatView aiName="Sage" />)
      await user.type(
        await screen.findByPlaceholderText("Type your message..."),
        "Hello?"
      )
      await user.click(screen.getByRole("button", { name: "Send" }))
    }

    it("shows the route's error instead of failing silently", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        json: async () => ({ error: "JournalBuddy couldn't reply right now." }),
      })

      await sendMessage()

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "JournalBuddy couldn't reply right now."
        )
      )
      expect(screen.getByRole("button", { name: "Send" })).not.toHaveAttribute(
        "aria-busy"
      )
    })

    it("reports a network failure and tells the user", async () => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"))

      await sendMessage()

      await waitFor(() =>
        expect(reportError).toHaveBeenCalledWith(
          new TypeError("Failed to fetch"),
          { action: "chat.send" }
        )
      )
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't reach Sage. Check your connection and try again."
      )
    })
  })

  it("uses the user's name for the AI in the header, greeting and avatar", async () => {
    navigation.params = new URLSearchParams("chatId=c7")
    vi.mocked(getChatMessages).mockResolvedValue([
      { id: "m1", role: "assistant", content: "Hi!" },
    ])

    renderWithProviders(<ChatView aiName="Sage Bot" />)

    expect(
      await screen.findByRole("heading", { name: "Chat with Sage Bot" })
    ).toBeInTheDocument()
    expect(screen.getByText("SB")).toBeInTheDocument()
  })

  it("greets with the AI's name in an empty chat", async () => {
    navigation.params = new URLSearchParams("chatId=c8")

    renderWithProviders(<ChatView aiName="Sage" />)

    expect(await screen.findByText(/Hello! I'm Sage\./)).toBeInTheDocument()
  })
})
