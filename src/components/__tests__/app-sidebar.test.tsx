import type { User } from "@supabase/supabase-js"
import { describe, expect, it, vi } from "vitest"

import { renderWithProviders, screen, within } from "@tests/integration"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"

const navigation = vi.hoisted(() => ({ pathname: "/" }))

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }))
vi.mock("@/app/login/actions", () => ({ signout: vi.fn() }))

const user = {
  email: "ada@example.com",
  user_metadata: { full_name: "Ada" },
} as unknown as User

const renderAt = (pathname: string) => {
  navigation.pathname = pathname
  return renderWithProviders(
    <SidebarProvider>
      <AppSidebar user={user} />
    </SidebarProvider>
  )
}

const activeLinks = () =>
  screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent)

describe("AppSidebar", () => {
  it("has no leftover 'Application' group label", () => {
    renderAt("/")
    expect(screen.queryByText("Application")).not.toBeInTheDocument()
  })

  it.each([
    ["/", "New Entry"],
    ["/entries", "Entries"],
    ["/entries/123/edit", "Entries"],
    ["/chat", "Discussions"],
    ["/inspirations", "Inspirations"],
    ["/settings", "Settings"],
  ])("marks exactly one tab active on %s", (pathname, tab) => {
    renderAt(pathname)
    expect(activeLinks()).toEqual([tab])
  })

  it("styles the active tab differently from the rest", () => {
    renderAt("/entries")
    const nav = screen.getByRole("link", { name: "Entries" }).closest("li")!
    expect(within(nav).getByRole("link", { name: "Entries" })).toHaveAttribute(
      "data-active",
      "true"
    )
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute(
      "data-active",
      "false"
    )
  })
})
