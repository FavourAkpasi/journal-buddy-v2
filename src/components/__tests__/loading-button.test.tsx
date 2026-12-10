import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { LoadingButton } from "@/components/loading-button"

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
