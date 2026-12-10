import { describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen } from "@tests/integration"

import { ViewToggle } from "@/components/view-toggle"

describe("ViewToggle", () => {
  it("renders an accessible button for each view", () => {
    renderWithProviders(<ViewToggle view="grid" onViewChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Grid view" })).toBeVisible()
    expect(screen.getByRole("button", { name: "List view" })).toBeVisible()
  })

  it("reports the chosen view", async () => {
    const onViewChange = vi.fn()
    const { user } = renderWithProviders(
      <ViewToggle view="grid" onViewChange={onViewChange} />
    )

    await user.click(screen.getByRole("button", { name: "List view" }))
    expect(onViewChange).toHaveBeenCalledWith("list")

    await user.click(screen.getByRole("button", { name: "Grid view" }))
    expect(onViewChange).toHaveBeenCalledWith("grid")
  })
})
