import { describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import LoginPage from "../page"

vi.mock("next/font/google", () => ({
  Instrument_Serif: () => ({ variable: "font-instrument-serif" }),
}))
vi.mock("../actions", () => ({
  login: vi.fn(),
  signup: vi.fn(),
  signInWithGoogle: vi.fn(),
  resendConfirmation: vi.fn(),
}))

describe("LoginPage", () => {
  it("shows the pitch, the demo, the sign-in card and the credit", () => {
    renderWithProviders(<LoginPage />)

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "A journal that remembers.",
      })
    ).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument()
    expect(
      screen.getByRole("img", { name: /Example conversation/ })
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Log in" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Favour Akpasi" })).toHaveAttribute(
      "href",
      "https://www.akpasi.com"
    )
  })
})
