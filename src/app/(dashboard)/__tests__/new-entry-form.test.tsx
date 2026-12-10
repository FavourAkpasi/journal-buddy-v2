import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
} from "@tests/integration"

import { createEntry } from "../actions"
import { NewEntryForm } from "../new-entry-form"

const router = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../actions", () => ({ createEntry: vi.fn() }))
// Tiptap doesn't run in jsdom; a textarea reports (html, text) the same way.
vi.mock("@/components/editor", () => ({
  Editor: ({
    onChange,
  }: {
    onChange: (html: string, text: string) => void
  }) => (
    <textarea
      aria-label="Entry body"
      onChange={(e) => onChange(`<p>${e.target.value}</p>`, e.target.value)}
    />
  ),
}))

const fillIn = async (user: ReturnType<typeof renderWithProviders>["user"]) => {
  await user.type(screen.getByLabelText("Entry title"), "A good day")
  await user.type(screen.getByLabelText("Entry body"), "Went for a walk")
}

describe("NewEntryForm", () => {
  beforeEach(() => {
    vi.mocked(createEntry).mockResolvedValue({
      success: "Entry created successfully",
      entryId: "e1",
    })
  })

  it("can't be saved while the body is empty", () => {
    renderWithProviders(<NewEntryForm />)
    expect(screen.getByRole("button", { name: "Save Entry" })).toBeDisabled()
  })

  it("shows a spinner and blocks double saves while saving", async () => {
    const request = deferred<{ success: string; entryId: string }>()
    vi.mocked(createEntry).mockReturnValue(request.promise)
    const { user } = renderWithProviders(<NewEntryForm />)
    await fillIn(user)
    const save = screen.getByRole("button", { name: "Save Entry" })

    await user.click(save)

    await waitFor(() => expect(save).toHaveAttribute("aria-busy", "true"))
    expect(save).toBeDisabled()
    await user.click(save)
    expect(createEntry).toHaveBeenCalledTimes(1)

    request.resolve({ success: "ok", entryId: "e1" })
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/entries/e1"))
  })

  it("sends the title, HTML and plain text", async () => {
    const { user } = renderWithProviders(<NewEntryForm />)
    await fillIn(user)

    await user.click(screen.getByRole("button", { name: "Save Entry" }))

    await waitFor(() => expect(createEntry).toHaveBeenCalled())
    const formData = vi.mocked(createEntry).mock.calls[0][0]
    expect(Object.fromEntries(formData)).toEqual({
      title: "A good day",
      content: "<p>Went for a walk</p>",
      plainText: "Went for a walk",
    })
  })

  it("stays disabled until there's both a title and a body", async () => {
    const { user } = renderWithProviders(<NewEntryForm />)
    const save = screen.getByRole("button", { name: "Save Entry" })

    await user.type(screen.getByLabelText("Entry body"), "Went for a walk")
    expect(save).toBeDisabled()

    await user.type(screen.getByLabelText("Entry title"), "A good day")
    await waitFor(() => expect(save).toBeEnabled())
  })

  it("explains a blank title", async () => {
    const { user } = renderWithProviders(<NewEntryForm />)
    const title = screen.getByLabelText("Entry title")

    await user.type(title, "x")
    await user.clear(title)

    expect(
      await screen.findByText("Give your entry a title.")
    ).toBeInTheDocument()
  })
})
