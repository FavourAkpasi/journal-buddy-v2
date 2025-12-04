import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { EntryView } from './entry-view'

export const dynamic = 'force-dynamic'

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        notFound()
    }

    const { data: entry } = await supabase
        .from('entries')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single()

    if (!entry) {
        notFound()
    }

    return <EntryView entry={entry} />
}
