import { describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import { renderWithProviders, screen, waitFor } from "@tests/integration"

import { AiPreferencesForm } from "../ai-preferences-form"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const saveButton = () => screen.getByRole("button", { name: "Save Changes" })

describe("AiPreferencesForm", () => {
  it("is disabled until something changes", () => {
    renderWithProviders(<AiPreferencesForm />)

    expect(saveButton()).toBeDisabled()
  })

  it("enables when the switch is toggled and disables when toggled back", async () => {
    const { user } = renderWithProviders(<AiPreferencesForm />)
    const proactive = screen.getByRole("switch", { name: /Proactive Mode/ })

    await user.click(proactive)
    expect(saveButton()).toBeEnabled()

    await user.click(proactive)
    expect(saveButton()).toBeDisabled()
  })

  it("saves a new name, then disables again", async () => {
    const { user } = renderWithProviders(<AiPreferencesForm />)
    const name = screen.getByLabelText("AI Name")

    await user.clear(name)
    await user.type(name, "Sage")
    await user.click(saveButton())

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Preferences saved")
    )
    expect(saveButton()).toBeDisabled()
  })

  it("requires a name", async () => {
    const { user } = renderWithProviders(<AiPreferencesForm />)

    await user.clear(screen.getByLabelText("AI Name"))
    await user.click(saveButton())

    expect(
      await screen.findByText("Give your companion a name.")
    ).toBeInTheDocument()
    expect(toast.success).not.toHaveBeenCalled()
  })
})
