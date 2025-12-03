import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { EditEntryForm } from './edit-form'

export default async function EditEntryPage({ params }: { params: { id: string } }) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const { data: entry } = await supabase
        .from('entries')
        .select('*')
        .eq('id', params.id)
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
