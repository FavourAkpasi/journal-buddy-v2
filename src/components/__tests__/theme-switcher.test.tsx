import { describe, expect, it } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { ThemeSwitcher } from "@/components/theme-switcher"

describe("ThemeSwitcher", () => {
  it("offers light, system and dark, with the current theme pressed", () => {
    renderWithProviders(<ThemeSwitcher />)

    expect(screen.getByRole("group", { name: "Theme" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Light theme" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(
      screen.getByRole("button", { name: "System theme" })
    ).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByRole("button", { name: "Dark theme" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
  })

  it("switches the theme", async () => {
    const { user } = renderWithProviders(<ThemeSwitcher />)
    const dark = screen.getByRole("button", { name: "Dark theme" })

    await user.click(dark)

    expect(dark).toHaveAttribute("aria-pressed", "true")
    expect(document.documentElement).toHaveClass("dark")

    await user.click(screen.getByRole("button", { name: "System theme" }))
    expect(
      screen.getByRole("button", { name: "System theme" })
    ).toHaveAttribute("aria-pressed", "true")
  })
})
