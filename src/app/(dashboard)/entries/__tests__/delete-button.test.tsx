import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import { renderWithProviders, screen } from "@tests/integration"

import { deleteEntry } from "../actions"
import { DeleteEntryButton } from "../delete-button"

vi.mock("../actions", () => ({ deleteEntry: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const openDialog = async (
  user: ReturnType<typeof renderWithProviders>["user"]
) => {
  await user.click(screen.getByRole("button"))
  return screen.getByRole("alertdialog")
}

describe("DeleteEntryButton", () => {
  beforeEach(() => {
    vi.mocked(deleteEntry).mockResolvedValue({ success: "ok" })
  })

  it("asks for confirmation, naming the entry", async () => {
    const { user } = renderWithProviders(
      <DeleteEntryButton id="e1" title="Morning pages" />
    )

    const dialog = await openDialog(user)
    expect(dialog).toHaveTextContent('"Morning pages"')
    expect(deleteEntry).not.toHaveBeenCalled()
  })

  it("does nothing when cancelled", async () => {
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(deleteEntry).not.toHaveBeenCalled()
  })

  it("deletes the entry and toasts success on confirm", async () => {
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Delete" }))

    expect(deleteEntry).toHaveBeenCalledWith("e1")
    expect(toast.success).toHaveBeenCalled()
  })

  it("toasts the server error when deletion fails", async () => {
    vi.mocked(deleteEntry).mockResolvedValue({ error: "nope" })
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Delete" }))

    expect(toast.error).toHaveBeenCalledWith("nope")
  })
})
