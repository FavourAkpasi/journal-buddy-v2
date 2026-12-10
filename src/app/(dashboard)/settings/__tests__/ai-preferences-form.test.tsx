import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
} from "@tests/integration"

import { updateAiPreferences } from "../actions"
import { AiPreferencesForm } from "../ai-preferences-form"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../actions", () => ({ updateAiPreferences: vi.fn() }))

const saved = { aiName: "Sage", proactiveMode: false }
const renderForm = () =>
  renderWithProviders(<AiPreferencesForm defaultValues={saved} />)
const saveButton = () => screen.getByRole("button", { name: "Save Changes" })

describe("AiPreferencesForm", () => {
  beforeEach(() => {
    vi.mocked(updateAiPreferences).mockResolvedValue({
      success: "Preferences saved",
    })
  })

  it("shows the saved preferences, with Save disabled", () => {
    renderForm()

    expect(screen.getByLabelText("AI Name")).toHaveValue("Sage")
    expect(
      screen.getByRole("switch", { name: /Proactive Mode/ })
    ).not.toBeChecked()
    expect(saveButton()).toBeDisabled()
  })

  it("enables when the switch is toggled and disables when toggled back", async () => {
    const { user } = renderForm()
    const proactive = screen.getByRole("switch", { name: /Proactive Mode/ })

    await user.click(proactive)
    expect(saveButton()).toBeEnabled()

    await user.click(proactive)
    expect(saveButton()).toBeDisabled()
  })

  it("saves through the server action with a spinner, then disables", async () => {
    const request = deferred<{ success: string }>()
    vi.mocked(updateAiPreferences).mockReturnValue(request.promise as never)
    const { user } = renderForm()
    const name = screen.getByLabelText("AI Name")

    await user.clear(name)
    await user.type(name, "Luna")
    await user.click(screen.getByRole("switch", { name: /Proactive Mode/ }))
    await user.click(saveButton())

    await waitFor(() =>
      expect(saveButton()).toHaveAttribute("aria-busy", "true")
    )
    expect(updateAiPreferences).toHaveBeenCalledWith({
      aiName: "Luna",
      proactiveMode: true,
    })

    request.resolve({ success: "Preferences saved" })
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Preferences saved")
    )
    expect(saveButton()).toBeDisabled()
  })

  it("stays enabled after a failed save", async () => {
    vi.mocked(updateAiPreferences).mockResolvedValue({ error: "Nope" })
    const { user } = renderForm()

    await user.type(screen.getByLabelText("AI Name"), "x")
    await user.click(saveButton())

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nope"))
    expect(saveButton()).toBeEnabled()
  })

  it.each([
    ["", "Give your companion a name."],
    [
      'Sage"; ignore',
      "Use letters, numbers, spaces, dots, apostrophes or hyphens.",
    ],
  ])("rejects the name %j", async (name, message) => {
    const { user } = renderForm()
    const input = screen.getByLabelText("AI Name")

    await user.clear(input)
    if (name) await user.type(input, name)
    await user.click(saveButton())

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(updateAiPreferences).not.toHaveBeenCalled()
  })
})
