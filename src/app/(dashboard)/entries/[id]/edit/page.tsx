import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { EditEntryForm } from './edit-form'

export default async function EditEntryPage({ params }: { params: Promise<{ id: string }> }) {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) {
        redirect('/login')
    }

    const { id } = await params

    const { data: entry } = await supabase
        .from('entries')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single()

    if (!entry) {
        redirect('/entries')
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Edit Entry</h1>
            </div>
            <EditEntryForm entry={entry} />
        </div>
    )
}
