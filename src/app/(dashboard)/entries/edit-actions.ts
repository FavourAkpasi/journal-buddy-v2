'use server'

import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { embed } from 'ai'
import { revalidatePath } from 'next/cache'

export async function updateEntry(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const id = formData.get('id') as string
    const title = formData.get('title') as string
    const content = formData.get('content') as string
    const plainText = formData.get('plainText') as string

    if (!id || !title || !content) {
        return { error: 'Missing required fields' }
    }

    try {
        // Generate new embedding
        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004') as any,
            value: `${title}\n\n${plainText}`,
        })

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
            return { error: error.message }
        }

        revalidatePath('/entries')
        return { success: 'Entry updated successfully' }
    } catch (error) {
        console.error('Update error:', error)
        return { error: 'Failed to update entry' }
    }
}
