import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "@tests/integration"

import { login, resendConfirmation, signInWithGoogle, signup } from "../actions"
import { AuthCard } from "../auth-card"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../actions", () => ({
  login: vi.fn(),
  signup: vi.fn(),
  signInWithGoogle: vi.fn(),
  resendConfirmation: vi.fn(),
}))

// Both tab panels stay mounted (the hidden one is aria-hidden), so look
// fields up in the one that's showing.
const panel = () => within(screen.getByRole("tabpanel"))

const fillLogin = async (
  user: ReturnType<typeof renderWithProviders>["user"]
) => {
  await user.type(panel().getByLabelText("Email"), "ada@example.com")
  await user.type(panel().getByLabelText("Password"), "secret123")
}

describe("AuthCard", () => {
  beforeEach(() => {
    vi.mocked(login).mockResolvedValue({ error: "Invalid login credentials" })
  })

  it("spins only the clicked button and disables the others while logging in", async () => {
    const request = deferred<{ error: string }>()
    vi.mocked(login).mockReturnValue(request.promise)
    const { user } = renderWithProviders(<AuthCard />)
    await fillLogin(user)
    const loginButton = screen.getByRole("button", { name: "Log in" })
    const google = screen.getByRole("button", { name: "Continue with Google" })

    await user.click(loginButton)

    await waitFor(() =>
      expect(loginButton).toHaveAttribute("aria-busy", "true")
    )
    expect(loginButton).toBeDisabled()
    expect(google).toBeDisabled()
    expect(google).not.toHaveAttribute("aria-busy")
    await user.click(loginButton)
    expect(login).toHaveBeenCalledTimes(1)

    request.resolve({ error: "Invalid login credentials" })
    await waitFor(() => expect(loginButton).toBeEnabled())
    expect(google).toBeEnabled()
  })

  it("shows the server's error and lets the user retry", async () => {
    const { user } = renderWithProviders(<AuthCard />)
    await fillLogin(user)

    await user.click(screen.getByRole("button", { name: "Log in" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invalid login credentials")
    )
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled()
  })

  it("logs in when Enter is pressed in the password field", async () => {
    const { user } = renderWithProviders(<AuthCard />)
    await user.type(panel().getByLabelText("Email"), "ada@example.com")
    await user.type(panel().getByLabelText("Password"), "secret123{Enter}")

    await waitFor(() => expect(login).toHaveBeenCalledTimes(1))
    expect(signInWithGoogle).not.toHaveBeenCalled()
  })

  it("keeps both forms mounted, hiding the inactive one from everyone", async () => {
    const { user } = renderWithProviders(<AuthCard />)
    const [loginPanel, signupPanel] = screen.getAllByRole("tabpanel", {
      hidden: true,
    })
    expect(signupPanel).toHaveAttribute("inert")
    expect(signupPanel).toHaveAttribute("aria-hidden", "true")

    await user.click(screen.getByRole("tab", { name: "Sign up" }))

    expect(loginPanel).toHaveAttribute("inert")
    expect(signupPanel).not.toHaveAttribute("inert")
  })

  it("switches to sign up from the login form's link", async () => {
    const { user } = renderWithProviders(<AuthCard />)

    await user.click(screen.getByRole("button", { name: "Create an account" }))

    expect(screen.getByRole("tab", { name: "Sign up" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
  })

  it("carries the typed email across when switching tabs", async () => {
    const { user } = renderWithProviders(<AuthCard />)
    await user.type(panel().getByLabelText("Email"), "ada@example.com")

    await user.click(screen.getByRole("tab", { name: "Sign up" }))
    expect(panel().getByLabelText("Email")).toHaveValue("ada@example.com")

    await user.clear(panel().getByLabelText("Email"))
    await user.type(panel().getByLabelText("Email"), "grace@example.com")
    await user.click(screen.getByRole("tab", { name: "Log in" }))
    expect(panel().getByLabelText("Email")).toHaveValue("ada@example.com")
  })

  it("shows a Google sign-in error instead of spinning forever", async () => {
    vi.mocked(signInWithGoogle).mockResolvedValue({ error: "OAuth disabled" })
    const { user } = renderWithProviders(<AuthCard />)

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("OAuth disabled")
    )
    expect(
      screen.getByRole("button", { name: "Continue with Google" })
    ).toBeEnabled()
  })

  describe("sign up", () => {
    const signUpAs = async (
      user: ReturnType<typeof renderWithProviders>["user"],
      email = "ada@example.com"
    ) => {
      await user.click(screen.getByRole("tab", { name: "Sign up" }))
      await user.type(panel().getByLabelText("Full name"), "Ada Lovelace")
      await user.type(panel().getByLabelText("Email"), email)
      await user.type(panel().getByLabelText("Password"), "secret123")
      await user.click(screen.getByRole("button", { name: "Create account" }))
    }

    beforeEach(() => {
      vi.mocked(signup).mockResolvedValue({
        success: "Check your email to continue sign in process",
      })
    })

    it("replaces the form with a check-your-email screen naming the address", async () => {
      const { user } = renderWithProviders(<AuthCard />)

      await signUpAs(user)

      expect(
        await screen.findByRole("heading", { name: "Check your email" })
      ).toBeInTheDocument()
      expect(screen.getByText("ada@example.com")).toBeInTheDocument()
      expect(screen.queryByLabelText("Password")).not.toBeInTheDocument()
    })

    it("keeps the form and shows the error when signup fails", async () => {
      vi.mocked(signup).mockResolvedValue({ error: "Password too weak" })
      const { user } = renderWithProviders(<AuthCard />)

      await signUpAs(user)

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Password too weak")
      )
      expect(
        screen.queryByRole("heading", { name: "Check your email" })
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole("button", { name: "Create account" })
      ).toBeEnabled()
    })

    it("goes back to the sign-up form to use a different email", async () => {
      const { user } = renderWithProviders(<AuthCard />)
      await signUpAs(user)

      await user.click(
        await screen.findByRole("button", { name: "Use a different email" })
      )

      expect(screen.getByRole("tab", { name: "Sign up" })).toHaveAttribute(
        "aria-selected",
        "true"
      )
      expect(panel().getByLabelText("Email")).toHaveValue("ada@example.com")
      expect(panel().getByLabelText("Password")).toHaveValue("")
    })

    it("goes back to the login tab", async () => {
      const { user } = renderWithProviders(<AuthCard />)
      await signUpAs(user)

      await user.click(
        await screen.findByRole("button", { name: "Back to login" })
      )

      expect(screen.getByRole("tab", { name: "Log in" })).toHaveAttribute(
        "aria-selected",
        "true"
      )
    })

    it("resends the confirmation with a spinner while in flight", async () => {
      const request = deferred<{ success: boolean }>()
      vi.mocked(resendConfirmation).mockReturnValue(request.promise as never)
      const { user } = renderWithProviders(<AuthCard />)
      await signUpAs(user)
      const resend = await screen.findByRole("button", {
        name: "Resend email",
      })

      await user.click(resend)

      await waitFor(() => expect(resend).toHaveAttribute("aria-busy", "true"))
      expect(resend).toBeDisabled()
      expect(resendConfirmation).toHaveBeenCalledWith("ada@example.com")

      request.resolve({ success: true })
      await waitFor(() => expect(resend).toBeEnabled())
      expect(toast.success).toHaveBeenCalledWith(
        "Sent another confirmation email to ada@example.com"
      )
    })

    it("shows a resend error, e.g. Supabase's rate limit", async () => {
      vi.mocked(resendConfirmation).mockResolvedValue({
        error:
          "For security purposes, you can only request this after 60 seconds.",
      })
      const { user } = renderWithProviders(<AuthCard />)
      await signUpAs(user)

      await user.click(
        await screen.findByRole("button", { name: "Resend email" })
      )

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "For security purposes, you can only request this after 60 seconds."
        )
      )
    })
  })
})
