import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
} from "@tests/integration"

import { updateEntry } from "../../../edit-actions"
import { EditEntryForm } from "../edit-form"

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))

vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../../../edit-actions", () => ({ updateEntry: vi.fn() }))
// Tiptap doesn't run in jsdom; a textarea reports (html, text) the same way.
vi.mock("@/components/editor", () => ({
  Editor: ({
    content,
    onChange,
  }: {
    content: string
    onChange: (html: string, text: string) => void
  }) => (
    <textarea
      aria-label="Entry body"
      defaultValue={content.replace(/<\/?p>/g, "")}
      onChange={(e) => onChange(`<p>${e.target.value}</p>`, e.target.value)}
    />
  ),
}))

const entry = { id: "e1", title: "A good day", content: "<p>Walked</p>" }
const updateButton = () => screen.getByRole("button", { name: "Update Entry" })

describe("EditEntryForm", () => {
  beforeEach(() => {
    vi.mocked(updateEntry).mockResolvedValue({
      success: "Entry updated successfully",
    })
  })

  it("is disabled until something changes", () => {
    renderWithProviders(<EditEntryForm entry={entry} />)

    expect(updateButton()).toBeDisabled()
  })

  it("enables on a title change and disables again when it's undone", async () => {
    const { user } = renderWithProviders(<EditEntryForm entry={entry} />)
    const title = screen.getByLabelText("Entry title")

    await user.type(title, "!")
    await waitFor(() => expect(updateButton()).toBeEnabled())

    await user.type(title, "{Backspace}")
    await waitFor(() => expect(updateButton()).toBeDisabled())
  })

  it("can't be saved with a blank title", async () => {
    const { user } = renderWithProviders(<EditEntryForm entry={entry} />)

    await user.clear(screen.getByLabelText("Entry title"))

    expect(
      await screen.findByText("Give your entry a title.")
    ).toBeInTheDocument()
    expect(updateButton()).toBeDisabled()
  })

  it("can't be saved with an empty body", async () => {
    const { user } = renderWithProviders(<EditEntryForm entry={entry} />)

    await user.clear(screen.getByLabelText("Entry body"))

    await waitFor(() => expect(updateButton()).toBeDisabled())
  })

  it("spins while saving, sends the edit, then returns to the list", async () => {
    const request = deferred<{ success: string }>()
    vi.mocked(updateEntry).mockReturnValue(request.promise as never)
    const { user } = renderWithProviders(<EditEntryForm entry={entry} />)
    await user.type(screen.getByLabelText("Entry body"), " far")

    await user.click(updateButton())

    await waitFor(() =>
      expect(updateButton()).toHaveAttribute("aria-busy", "true")
    )
    const formData = vi.mocked(updateEntry).mock.calls[0][0]
    expect(Object.fromEntries(formData)).toEqual({
      id: "e1",
      title: "A good day",
      content: "<p>Walked far</p>",
      plainText: "Walked far",
    })

    request.resolve({ success: "Entry updated successfully" })
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/entries"))
    expect(router.refresh).toHaveBeenCalled()
  })

  it("stays on the page and shows the error when saving fails", async () => {
    vi.mocked(updateEntry).mockResolvedValue({
      error: "Failed to update entry",
    })
    const { user } = renderWithProviders(<EditEntryForm entry={entry} />)
    await user.type(screen.getByLabelText("Entry title"), "!")

    await user.click(updateButton())

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to update entry")
    )
    expect(router.push).not.toHaveBeenCalled()
    expect(updateButton()).toBeEnabled()
  })
})
