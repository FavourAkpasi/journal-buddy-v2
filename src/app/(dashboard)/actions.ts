'use server'

import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { embed } from 'ai'
import { revalidatePath } from 'next/cache'

export async function createEntry(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const title = formData.get('title') as string
    const content = formData.get('content') as string
    const plainText = formData.get('plainText') as string // For embedding

    if (!title || !content) {
        return { error: 'Title and content are required' }
    }

    try {
        // Generate embedding for the entry content
        const { embedding } = await embed({
            model: google.textEmbeddingModel('gemini-embedding-001') as any,
            value: `${title}\n\n${plainText}`,
        })

        const { data: insertedEntry, error } = await supabase
            .from('entries')
            .insert({
                user_id: user.id,
                title,
                content, // HTML content
                embedding: embedding.length > 768 ? embedding.slice(0, 768) : embedding,
            })
            .select('id')
            .single()

        if (error) {
            console.error('Supabase error:', error)
            return { error: error.message }
        }

        revalidatePath('/')
        revalidatePath('/entries')
        return { success: 'Entry created successfully', entryId: insertedEntry.id }
    } catch (error) {
        console.error('Embedding error:', error)
        return { error: 'Failed to process entry. Please try again.' }
    }
}
