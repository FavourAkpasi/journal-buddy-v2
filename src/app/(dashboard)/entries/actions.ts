'use server'

import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function deleteEntry(id: string) {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const { error } = await supabase
        .from('entries')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/entries')
    return { success: 'Entry deleted successfully' }
}
