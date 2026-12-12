import { createClient } from "@supabase/supabase-js"

import { reportError } from "@/lib/report-error"

/**
 * Free Supabase projects pause after a week without activity. The daily
 * `supabase-keep-alive` schedule (vercel.json) calls this to run one cheap
 * query so the database stays awake.
 *
 * There's no signed-in user here, so it uses a plain anon client. Row-level
 * security still applies: the count reads no rows and returns no data.
 */
export const pingDatabase = async () => {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )

  const { error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })

  if (error) {
    reportError(error, { action: "keep_alive.ping" })
    // Fail the run so it shows as failed in Vercel's schedule history.
    throw new Error("Keep-alive query failed")
  }
}
