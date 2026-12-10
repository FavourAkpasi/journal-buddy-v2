import { describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen, waitFor } from "@tests/integration"

import { LoadingButton, SubmitButton } from "@/components/loading-button"

describe("LoadingButton", () => {
  it("is enabled and shows its icon when idle", () => {
    renderWithProviders(
      <LoadingButton icon={<svg data-testid="icon" />}>Save</LoadingButton>
    )

    const button = screen.getByRole("button", { name: "Save" })
    expect(button).toBeEnabled()
    expect(button).not.toHaveAttribute("aria-busy")
    expect(screen.getByTestId("icon")).toBeInTheDocument()
  })

  it("is disabled, busy and swaps the icon for a spinner while loading", () => {
    renderWithProviders(
      <LoadingButton loading icon={<svg data-testid="icon" />}>
        Save
      </LoadingButton>
    )

    const button = screen.getByRole("button", { name: "Save" })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("aria-busy", "true")
    expect(button.querySelector(".animate-spin")).not.toBeNull()
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument()
  })
})

describe("SubmitButton", () => {
  it("is disabled with a spinner while its form action runs, then resets", async () => {
    let finish = () => {}
    const action = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve))
    )
    const { user } = renderWithProviders(
      <form action={action}>
        <SubmitButton>Save Entry</SubmitButton>
      </form>
    )
    const button = screen.getByRole("button", { name: "Save Entry" })

    await user.click(button)

    await waitFor(() => expect(button).toBeDisabled())
    expect(button).toHaveAttribute("aria-busy", "true")

    // A second click while pending doesn't submit again.
    await user.click(button)
    expect(action).toHaveBeenCalledTimes(1)

    finish()
    await waitFor(() => expect(button).toBeEnabled())
  })
})
