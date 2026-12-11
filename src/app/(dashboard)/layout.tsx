import type { ReactNode } from "react"
import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { getAuthUser } from "@/lib/supabase/auth"

type DashboardLayoutProps = { children: ReactNode }

const DashboardLayout = async ({ children }: DashboardLayoutProps) => {
  // Cached per request: the page below reuses this check.
  const user = await getAuthUser()

  if (!user) {
    redirect("/login")
  }

  return (
    <SidebarProvider>
      <AppSidebar user={user} />
      <main className="w-full">
        <div className="flex items-center p-4">
          <SidebarTrigger />
        </div>
        <div className="p-4 pt-0">{children}</div>
      </main>
    </SidebarProvider>
  )
}

export default DashboardLayout
