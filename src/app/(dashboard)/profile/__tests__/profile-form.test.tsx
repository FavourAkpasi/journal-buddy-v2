import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "@tests/integration"

import type { AuthUser } from "@/lib/supabase/auth"
import type { Profile } from "@/types/database"

import { updateProfile } from "../actions"
import { ProfileForm } from "../profile-form"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../actions", () => ({ updateProfile: vi.fn() }))

const user: AuthUser = {
  id: "user-1",
  email: "ada@example.com",
  user_metadata: {},
}

const profileWith = (hobbies: string[]) =>
  ({
    full_name: "Ada",
    preferences: { age: 36, hobbies },
  }) as unknown as Profile

const renderForm = (hobbies: string[] = []) =>
  renderWithProviders(
    <ProfileForm user={user} profile={profileWith(hobbies)} />
  )

const hobbyList = () => screen.queryByRole("list", { name: "Your hobbies" })
const hobbyNames = () =>
  within(hobbyList() ?? document.createElement("ul"))
    .queryAllByRole("listitem")
    .map((item) => item.textContent)

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.mocked(updateProfile).mockResolvedValue({ success: "Saved" })
  })

  it("shows an example age placeholder", () => {
    renderForm()

    expect(screen.getByLabelText("Age")).toHaveAttribute(
      "placeholder",
      "e.g. 25"
    )
  })

  it("lists saved hobbies under the input", () => {
    renderForm(["Chess", "Hiking"])

    expect(hobbyNames()).toEqual(["Chess", "Hiking"])
    expect(screen.getByText("2/10")).toBeInTheDocument()
  })

  it("adds a hobby with the Add button or Enter, without submitting", async () => {
    const { user } = renderForm()
    const input = screen.getByLabelText("Hobbies")

    await user.type(input, "Chess")
    await user.click(screen.getByRole("button", { name: "Add" }))
    await user.type(input, "  rock  climbing {Enter}")

    expect(hobbyNames()).toEqual(["Chess", "rock climbing"])
    expect(input).toHaveValue("")
    expect(updateProfile).not.toHaveBeenCalled()
  })

  it("explains why a duplicate can't be added", async () => {
    const { user } = renderForm(["Chess"])

    await user.type(screen.getByLabelText("Hobbies"), "chess{Enter}")

    expect(screen.getByText('"chess" is already added.')).toBeInTheDocument()
    expect(hobbyNames()).toEqual(["Chess"])
  })

  it("disables the input and Add button at 10 hobbies", async () => {
    const nine = Array.from({ length: 9 }, (_, i) => `Hobby ${i}`)
    const { user } = renderForm(nine)
    const input = screen.getByLabelText("Hobbies")

    await user.type(input, "Tenth{Enter}")

    expect(input).toBeDisabled()
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled()
    expect(input).toHaveAttribute(
      "placeholder",
      "You've added the maximum of 10 hobbies"
    )
  })

  it("removes a hobby only after confirming", async () => {
    const { user } = renderForm(["Chess", "Hiking"])

    await user.click(screen.getByRole("button", { name: "Remove Chess" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText("Remove “Chess”?")).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))
    expect(hobbyNames()).toEqual(["Chess", "Hiking"])

    await user.click(screen.getByRole("button", { name: "Remove Chess" }))
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Remove",
      })
    )
    expect(hobbyNames()).toEqual(["Hiking"])
  })

  it("submits every hobby with the form", async () => {
    const { user } = renderForm(["Chess"])

    await user.type(screen.getByLabelText("Hobbies"), "Hiking{Enter}")
    await user.click(screen.getByRole("button", { name: "Save Changes" }))

    await waitFor(() => expect(updateProfile).toHaveBeenCalled())
    const formData = vi.mocked(updateProfile).mock.calls[0][0]
    expect(formData.getAll("hobbies")).toEqual(["Chess", "Hiking"])
    expect(formData.get("age")).toBe("36")
  })

  describe("Save Changes", () => {
    const saveButton = () =>
      screen.getByRole("button", { name: "Save Changes" })

    it("is disabled until something changes", () => {
      renderForm(["Chess"])

      expect(saveButton()).toBeDisabled()
    })

    it("enables on an edit and disables again when it's undone", async () => {
      const { user } = renderForm()
      const name = screen.getByLabelText("Full Name")

      await user.type(name, "x")
      expect(saveButton()).toBeEnabled()

      await user.type(name, "{Backspace}")
      expect(saveButton()).toBeDisabled()
    })

    it("stays disabled while a hobby is only being typed", async () => {
      const { user } = renderForm()

      await user.type(screen.getByLabelText("Hobbies"), "Chess")

      expect(saveButton()).toBeDisabled()
    })

    it("enables when a hobby is added, and disables when it's removed again", async () => {
      const { user } = renderForm(["Chess"])

      await user.type(screen.getByLabelText("Hobbies"), "Hiking{Enter}")
      expect(saveButton()).toBeEnabled()

      await user.click(screen.getByRole("button", { name: "Remove Hiking" }))
      await user.click(
        within(await screen.findByRole("alertdialog")).getByRole("button", {
          name: "Remove",
        })
      )
      expect(saveButton()).toBeDisabled()
    })

    it("spins while saving, then disables once the change is saved", async () => {
      const request = deferred<{ success: string }>()
      vi.mocked(updateProfile).mockReturnValue(request.promise as never)
      const { user } = renderForm()

      await user.type(screen.getByLabelText("Age"), "{Backspace}{Backspace}40")
      await user.click(saveButton())

      await waitFor(() =>
        expect(saveButton()).toHaveAttribute("aria-busy", "true")
      )
      expect(saveButton()).toBeDisabled()

      request.resolve({ success: "Profile updated successfully" })
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Profile updated successfully"
        )
      )
      expect(saveButton()).not.toHaveAttribute("aria-busy")
      expect(saveButton()).toBeDisabled()
    })

    it("stays enabled after a failed save so the user can retry", async () => {
      vi.mocked(updateProfile).mockResolvedValue({ error: "db down" })
      const { user } = renderForm()

      await user.type(screen.getByLabelText("Full Name"), " Lovelace")
      await user.click(saveButton())

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith("db down"))
      expect(saveButton()).toBeEnabled()
    })

    it("shows an invalid age instead of submitting", async () => {
      const { user } = renderForm()

      await user.clear(screen.getByLabelText("Age"))
      await user.type(screen.getByLabelText("Age"), "200")
      await user.click(saveButton())

      expect(
        await screen.findByText("Age must be a whole number from 1 to 120.")
      ).toBeInTheDocument()
      expect(updateProfile).not.toHaveBeenCalled()
    })
  })
})
