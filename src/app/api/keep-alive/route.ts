import { handleSchedule } from "@vercel/schedules"

import { pingDatabase } from "@/lib/supabase/keep-alive"

// Private: the `schedule/v1beta` trigger in vercel.json means only Vercel's
// scheduler can invoke it. handleSchedule rejects anything that isn't a
// schedule dispatch with a 400 before the ping runs.
export const POST = handleSchedule(() => pingDatabase())
