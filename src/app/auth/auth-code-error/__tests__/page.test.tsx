import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import AuthCodeErrorPage from "../page"

describe("AuthCodeErrorPage", () => {
  it("explains the failure and links back to login", () => {
    renderWithProviders(<AuthCodeErrorPage />)

    expect(
      screen.getByRole("heading", {
        name: /couldn't sign you in with that link/i,
      })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute(
      "href",
      "/login"
    )
  })
})
