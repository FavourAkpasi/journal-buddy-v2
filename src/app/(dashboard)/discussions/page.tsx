import { createClient } from '@/lib/supabase/server'
import { getAllChats } from './actions'
import { DiscussionsClient } from './discussions-view'

export default async function DiscussionsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const chats = await getAllChats()

    // Fetch entries for the new chat dialog
    const { data: entries } = await supabase
        .from('entries')
        .select('id, title, created_at')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(20)

    return <DiscussionsClient chats={chats || []} entries={entries || []} />
}
