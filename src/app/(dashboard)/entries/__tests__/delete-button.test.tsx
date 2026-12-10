import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
} from "@tests/integration"

import { deleteEntry } from "../actions"
import { DeleteEntryButton } from "../delete-button"

const router = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => router,
}))
vi.mock("../actions", () => ({ deleteEntry: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const openDialog = async (
  user: ReturnType<typeof renderWithProviders>["user"]
) => {
  await user.click(screen.getByRole("button", { name: "Delete entry" }))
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

  it("stays open with a spinner and blocks double deletes while in flight", async () => {
    const request = deferred<{ success: string }>()
    vi.mocked(deleteEntry).mockReturnValue(request.promise)
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    const dialog = await openDialog(user)
    const confirm = screen.getByRole("button", { name: "Delete" })
    await user.click(confirm)

    expect(dialog).toBeInTheDocument()
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute("aria-busy", "true")
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    await user.click(confirm)
    expect(deleteEntry).toHaveBeenCalledTimes(1)

    request.resolve({ success: "ok" })
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  it("keeps the dialog open when deletion fails", async () => {
    vi.mocked(deleteEntry).mockResolvedValue({ error: "nope" })
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Delete" }))

    expect(toast.error).toHaveBeenCalledWith("nope")
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled()
  })

  it("navigates away after deleting from the entry's own page", async () => {
    const { user } = renderWithProviders(
      <DeleteEntryButton id="e1" redirectTo="/entries" />
    )

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/entries"))
  })

  it("stays on the page when no redirect is given", async () => {
    const { user } = renderWithProviders(<DeleteEntryButton id="e1" />)

    await openDialog(user)
    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(router.push).not.toHaveBeenCalled()
  })
})
