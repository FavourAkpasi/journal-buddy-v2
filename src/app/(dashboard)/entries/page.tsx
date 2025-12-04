import { createClient } from '@/lib/supabase/server'
import { EntriesClient } from './entries-view'

export const dynamic = 'force-dynamic'

export default async function EntriesPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: entries } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

    return <EntriesClient entries={entries || []} />
}
