import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"

import {
  deferred,
  renderWithProviders,
  screen,
  waitFor,
} from "@tests/integration"

import { login, signInWithGoogle } from "../actions"
import LoginPage from "../page"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("../actions", () => ({
  login: vi.fn(),
  signup: vi.fn(),
  signInWithGoogle: vi.fn(),
}))

const fillLogin = async (
  user: ReturnType<typeof renderWithProviders>["user"]
) => {
  await user.type(screen.getByLabelText("Email"), "ada@example.com")
  await user.type(screen.getByLabelText("Password"), "secret123")
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.mocked(login).mockResolvedValue({ error: "Invalid login credentials" })
  })

  it("spins only the clicked button and disables the others while logging in", async () => {
    const request = deferred<{ error: string }>()
    vi.mocked(login).mockReturnValue(request.promise)
    const { user } = renderWithProviders(<LoginPage />)
    await fillLogin(user)
    const loginButton = screen.getByRole("button", { name: "Login" })
    const google = screen.getByRole("button", { name: "Google" })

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
    const { user } = renderWithProviders(<LoginPage />)
    await fillLogin(user)

    await user.click(screen.getByRole("button", { name: "Login" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Invalid login credentials")
    )
    expect(screen.getByRole("button", { name: "Login" })).toBeEnabled()
  })

  it("shows a Google sign-in error instead of spinning forever", async () => {
    vi.mocked(signInWithGoogle).mockResolvedValue({ error: "OAuth disabled" })
    const { user } = renderWithProviders(<LoginPage />)

    await user.click(screen.getByRole("button", { name: "Google" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("OAuth disabled")
    )
    expect(screen.getByRole("button", { name: "Google" })).toBeEnabled()
  })
})
