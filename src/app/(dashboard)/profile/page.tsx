import { redirect } from "next/navigation"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAuthUser } from "@/lib/supabase/auth"
import { createClient } from "@/lib/supabase/server"
import type { Profile } from "@/types/database"

import { ProfileForm } from "./profile-form"

type StatProps = { label: string; value: number | null }

const Stat = ({ label, value }: StatProps) => (
  <div className="rounded-lg border p-4 text-center">
    <div className="text-2xl font-bold">{value ?? "—"}</div>
    <div className="text-sm text-muted-foreground">{label}</div>
  </div>
)

const ProfilePage = async () => {
  const [supabase, user] = await Promise.all([
    createClient(),
    getAuthUser(),
  ])

  if (!user) {
    redirect("/login")
  }

  // Counted live (head: true fetches no rows). `profiles.stats` was never
  // written, so the page used to show 0 for everyone.
  const [{ data: profile }, { count: totalEntries }, { count: totalChats }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("chats")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ])

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Profile</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your Details</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm user={user} profile={profile as Profile | null} />
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader>
            <CardTitle>Statistics</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Stat label="Total Entries" value={totalEntries} />
            <Stat label="Total Chats" value={totalChats} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ProfilePage
