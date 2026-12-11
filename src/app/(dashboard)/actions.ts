'use server'

import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { embedEntry } from '@/lib/ai/embeddings'
import { htmlToPlainText } from '@/lib/html-to-text'
import { reportError } from '@/lib/report-error'
import { revalidatePath } from 'next/cache'

export async function createEntry(formData: FormData) {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const title = formData.get('title') as string
    const content = formData.get('content') as string
    // The editor's plain text, for embedding; fall back to the HTML if absent.
    const plainText =
        (formData.get('plainText') as string | null) || htmlToPlainText(content ?? '')

    if (!title || !content) {
        return { error: 'Title and content are required' }
    }

    try {
        const embedding = await embedEntry(title, plainText)

        const { data: insertedEntry, error } = await supabase
            .from('entries')
            .insert({
                user_id: user.id,
                title,
                content, // HTML content
                embedding,
            })
            .select('id')
            .single()

        if (error) {
            reportError(error, { action: 'entries.create' })
            return { error: error.message }
        }

        revalidatePath('/')
        revalidatePath('/entries')
        return { success: 'Entry created successfully', entryId: insertedEntry.id }
    } catch (error) {
        reportError(error, { action: 'entries.create' })
        return { error: 'Failed to process entry. Please try again.' }
    }
}
