import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StrictMode, type ComponentProps } from "react"
import { toast } from "sonner"

import { renderWithProviders, screen, waitFor } from "@tests/integration"

import { reportError } from "@/lib/report-error"

import { ChatView } from "../chat-view"

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))
vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }))

const CHAT_ID = "c0ffee00-0000-4000-8000-000000000001"

const fetchMock = vi.fn()

const postedBodies = () =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body as string))

const renderChat = (props: Partial<ComponentProps<typeof ChatView>> = {}) =>
  renderWithProviders(
    <ChatView
      chatId={CHAT_ID}
      aiName="Sage"
      entry={null}
      initialMessages={[]}
      {...props}
    />
  )

describe("ChatView", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        assistantMessage: { id: "a1", role: "assistant", content: "Hi there" },
      }),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("shows a saved chat's messages without calling the AI", () => {
    renderChat({
      initialMessages: [
        { id: "m1", role: "user", content: "Rough day" },
        { id: "m2", role: "assistant", content: "Want to talk about it?" },
      ],
    })

    expect(screen.getByText("Rough day")).toBeVisible()
    expect(screen.getByText("Want to talk about it?")).toBeVisible()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("never renders a message's HTML, from the user or the AI", () => {
    renderChat({
      initialMessages: [
        { id: "m1", role: "user", content: '<img src=x onerror="x()">' },
        { id: "m2", role: "assistant", content: '<img src=y onerror="y()">' },
      ],
    })

    expect(screen.getByText('<img src=x onerror="x()">')).toBeVisible()
    expect(document.querySelector("img")).toBeNull()
  })

  it("renders the AI's Markdown", () => {
    renderChat({
      initialMessages: [
        { id: "m1", role: "assistant", content: "You did **great**." },
      ],
    })

    expect(screen.getByText("great").tagName).toBe("STRONG")
  })

  it("opens a new chat about an entry by showing it and asking the AI about it", async () => {
    renderChat({
      entry: { id: "e1", title: "Big news", text: "Got the job" },
    })

    expect(screen.getByText("Got the job")).toBeVisible()
    expect(screen.getByText("Big news")).toBeVisible()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({
      chatId: CHAT_ID,
      entryId: "e1",
      isPrivate: false,
      message: {
        role: "user",
        content: 'I want to talk about my journal entry titled "Big news"',
      },
    })
    expect(await screen.findByText("Hi there")).toBeVisible()
  })

  it("asks about the entry only once under Strict Mode", async () => {
    renderWithProviders(
      <StrictMode>
        <ChatView
          chatId={CHAT_ID}
          aiName="Sage"
          entry={{ id: "e1", title: "Big news", text: "Got the job" }}
          initialMessages={[]}
        />
      </StrictMode>
    )

    expect(await screen.findByText("Hi there")).toBeVisible()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it("doesn't ask about the entry again when the chat already has messages", () => {
    renderChat({
      entry: { id: "e1", title: "Big news", text: "Got the job" },
      initialMessages: [
        { id: "m1", role: "assistant", content: "Welcome back" },
      ],
    })

    expect(screen.getByText("Welcome back")).toBeVisible()
    expect(screen.queryByText("Got the job")).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("sends typed messages with the chat id", async () => {
    const { user } = renderChat()

    await user.type(
      screen.getByPlaceholderText("Type your message..."),
      "Feeling better"
    )
    await user.click(screen.getByRole("button", { name: "Send" }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({
      chatId: CHAT_ID,
      entryId: null,
      message: { content: "Feeling better" },
    })
    expect(screen.getByText("Feeling better")).toBeVisible()
    expect(await screen.findByText("Hi there")).toBeVisible()
  })

  it("sends private messages with isPrivate", async () => {
    const { user } = renderChat()

    await user.click(screen.getByRole("switch", { name: "Private Mode" }))
    expect(
      screen.getByText("(Private Mode: Chat will not be saved)")
    ).toBeVisible()
    await user.type(screen.getByLabelText("Message"), "Secret{Enter}")

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({ isPrivate: true })
  })

  it("sends on Enter and clears the input", async () => {
    const { user } = renderChat()
    const input = screen.getByLabelText("Message")

    await user.type(input, "Hello{Enter}")

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(postedBodies()[0]).toMatchObject({ message: { content: "Hello" } })
    expect(input).toHaveValue("")
  })

  it("doesn't send a blank message", async () => {
    const { user } = renderChat()

    await user.type(screen.getByLabelText("Message"), "   {Enter}")

    expect(fetchMock).not.toHaveBeenCalled()
  })

  describe("when a reply fails", () => {
    const sendMessage = async () => {
      const { user } = renderChat()
      await user.type(
        screen.getByPlaceholderText("Type your message..."),
        "Hello?"
      )
      await user.click(screen.getByRole("button", { name: "Send" }))
    }

    it("shows the route's error instead of failing silently", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Sage couldn't reply right now." }),
      })

      await sendMessage()

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "Sage couldn't reply right now."
        )
      )
      expect(screen.getByRole("button", { name: "Send" })).not.toHaveAttribute(
        "aria-busy"
      )
    })

    it("falls back to a generic error when the route sends none", async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        json: async () => {
          throw new SyntaxError("Unexpected end of JSON input")
        },
      })

      await sendMessage()

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "Sage couldn't reply right now. Please try again."
        )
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

  it("uses the user's name for the AI in the header and avatar", () => {
    renderChat({
      aiName: "Sage Bot",
      initialMessages: [{ id: "m1", role: "assistant", content: "Hi!" }],
    })

    expect(
      screen.getByRole("heading", { name: "Chat with Sage Bot" })
    ).toBeInTheDocument()
    expect(screen.getByText("SB")).toBeInTheDocument()
  })

  it("greets with the AI's name in an empty chat", () => {
    renderChat()

    expect(screen.getByText(/Hello! I'm Sage\./)).toBeInTheDocument()
  })
})
