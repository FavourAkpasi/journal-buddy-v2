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

const renderAt = (pathname: string, asUser: User = user) => {
  navigation.pathname = pathname
  return renderWithProviders(
    <SidebarProvider>
      <AppSidebar user={asUser} />
    </SidebarProvider>
  )
}

const userNamed = (fullName?: string) =>
  ({
    email: "ada@example.com",
    user_metadata: fullName === undefined ? {} : { full_name: fullName },
  }) as unknown as User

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

  describe("user menu", () => {
    it.each([
      ["ada", "A"],
      ["ada lovelace", "AL"],
      ["Ada King Lovelace", "AK"],
    ])(
      "shows initials for %j instead of a fixed placeholder",
      (name, initials) => {
        renderAt("/", userNamed(name))

        expect(screen.getByText(initials)).toBeInTheDocument()
        expect(screen.queryByText("JB")).not.toBeInTheDocument()
      }
    )

    it("capitalises the first letter of the name", () => {
      renderAt("/", userNamed("ada lovelace"))

      expect(screen.getByText("Ada lovelace")).toBeInTheDocument()
    })

    it("falls back to 'User' and the email's initial without a name", () => {
      renderAt("/", userNamed())

      expect(screen.getByText("User")).toBeInTheDocument()
      expect(screen.getByText("A")).toBeInTheDocument()
    })
  })
})
