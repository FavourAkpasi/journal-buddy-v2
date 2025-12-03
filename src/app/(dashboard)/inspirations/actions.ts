'use server'

import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { generateObject } from 'ai'
import { z } from 'zod'

export async function generateInspirations() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    // Fetch user profile and recent entries for context
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    const { data: recentEntries } = await supabase
        .from('entries')
        .select('title, content')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3)

    const context = `
    User Profile:
    Name: ${profile?.full_name || 'Unknown'}
    Age: ${profile?.preferences?.age || 'Unknown'}
    Hobbies: ${profile?.preferences?.hobbies || 'Unknown'}

    Recent Entries:
    ${recentEntries?.map(e => `- ${e.title}`).join('\n') || 'None'}
  `

    const promptSchema = z.object({
        prompts: z.array(z.object({
            title: z.string(),
            description: z.string(),
        })).length(3),
    })

    try {
        const { object } = await generateObject({
            model: google('gemini-1.5-pro-latest') as any,
            schema: promptSchema,
            prompt: `Generate 3 unique and engaging journaling prompts for this user based on their profile and recent entries. 
      Avoid repeating recent topics but you can suggest follow-up questions.
      Make them personal and thought-provoking.
      
      Context:
      ${context}`,
        })

        return { prompts: (object as z.infer<typeof promptSchema>).prompts }
    } catch (error) {
        console.error('Inspiration generation error:', error)
        return { error: 'Failed to generate inspirations' }
    }
}
