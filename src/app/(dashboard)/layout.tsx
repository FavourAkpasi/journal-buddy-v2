import { AppSidebar } from '@/components/app-sidebar'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    return (
        <SidebarProvider>
            <AppSidebar user={user} />
            <main className="w-full">
                <div className="flex items-center p-4">
                    <SidebarTrigger />
                </div>
                <div className="p-4 pt-0">
                    {children}
                </div>
            </main>
        </SidebarProvider>
    )
}
