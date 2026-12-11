'use server'

import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { embedEntry } from '@/lib/ai/embeddings'
import { htmlToPlainText } from '@/lib/html-to-text'
import { reportError } from '@/lib/report-error'
import { revalidatePath } from 'next/cache'

export async function updateEntry(formData: FormData) {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const id = formData.get('id') as string
    const title = formData.get('title') as string
    const content = formData.get('content') as string
    // The edit form only has the editor's plain text if the body was edited
    // (e.g. not for a title-only change), so derive it from the HTML otherwise.
    const plainText =
        (formData.get('plainText') as string | null) || htmlToPlainText(content ?? '')

    if (!id || !title || !content) {
        return { error: 'Missing required fields' }
    }

    try {
        const embedding = await embedEntry(title, plainText)

        const { error } = await supabase
            .from('entries')
            .update({
                title,
                content,
                embedding,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .eq('user_id', user.id)

        if (error) {
            reportError(error, { action: 'entries.update' })
            return { error: error.message }
        }

        revalidatePath('/entries')
        return { success: 'Entry updated successfully' }
    } catch (error) {
        reportError(error, { action: 'entries.update' })
        return { error: 'Failed to update entry' }
    }
}
