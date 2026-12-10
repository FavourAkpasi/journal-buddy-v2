"use client"

import type { User as AuthUser } from "@supabase/supabase-js"
import {
  Book,
  MessageSquare,
  Settings,
  User,
  LogOut,
  Sparkles,
  PlusCircle,
  Loader2,
} from "lucide-react"
import { useTransition } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signout } from "@/app/login/actions"
import { isNavItemActive } from "@/lib/nav"
import { capitalizeFirst, getInitials } from "@/lib/user-display"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

// Menu items. `matches` lists extra route prefixes that belong to the tab
// (e.g. an open chat lives under Discussions).
const items = [
  {
    title: "New Entry",
    url: "/",
    icon: PlusCircle,
  },
  {
    title: "Entries",
    url: "/entries",
    icon: Book,
  },
  {
    title: "Discussions",
    url: "/discussions",
    matches: ["/chat"],
    icon: MessageSquare,
  },
  {
    title: "Inspirations",
    url: "/inspirations",
    icon: Sparkles,
  },
  {
    title: "Profile",
    url: "/profile",
    icon: User,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
]

export function AppSidebar({ user }: { user: AuthUser }) {
  const pathname = usePathname()
  const [isSigningOut, startSignOut] = useTransition()
  const fullName: string | undefined = user?.user_metadata?.full_name
  const displayName = capitalizeFirst(fullName) || "User"
  const initials = getInitials(fullName, user?.email)

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Book className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold">JournalBuddy</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = isNavItemActive(pathname, item)
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      // The stock accent is near-invisible against the
                      // sidebar background; use the primary colour.
                      className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:hover:bg-sidebar-primary/90 data-[active=true]:hover:text-sidebar-primary-foreground"
                    >
                      <Link
                        href={item.url}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage
                      src={user?.user_metadata?.avatar_url}
                      alt={displayName}
                    />
                    <AvatarFallback className="rounded-lg">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {displayName}
                    </span>
                    <span className="truncate text-xs">{user?.email}</span>
                  </div>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuItem
                  disabled={isSigningOut}
                  onSelect={(event) => {
                    // Keep the menu open to show progress; the action
                    // redirects to /login when done.
                    event.preventDefault()
                    startSignOut(() => signout())
                  }}
                >
                  {isSigningOut ? (
                    <Loader2
                      className="mr-2 h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut className="mr-2 h-4 w-4" />
                  )}
                  {isSigningOut ? "Logging out…" : "Log out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
