'use server'

import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { generateObject } from 'ai'
import { z } from 'zod'

export async function generateInspirations() {
    // Debug logs (you can remove these once it works)
    console.log("------------------------------------------------");
    console.log("Checking Key Availability:", !!process.env.GOOGLE_GENERATIVE_AI_API_KEY);
    console.log("------------------------------------------------");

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

    // Build context string safely handling missing data
    const context = `
    User Profile:
    Name: ${profile?.full_name || 'Unknown'}
    Age: ${profile?.preferences?.age || 'Unknown'}
    Hobbies: ${profile?.preferences?.hobbies || 'Unknown'}

    Recent Entry Titles (Do not repeat these topics):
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
            // FIX: Changed from 'gemini-1.5-pro' to 'gemini-1.5-flash'
            model: google('gemini-2.5-flash'),

            // OPTIONAL: Added system prompt for better persona
            system: "You are an empathetic, insightful journaling coach. Your goal is to help the user reflect deeply.",

            schema: promptSchema,
            prompt: `Generate 3 unique and engaging journaling prompts for this user based on their profile and recent entries. 
            
            Context:
            ${context}`,
        })

        return { prompts: (object as z.infer<typeof promptSchema>).prompts }
    } catch (error) {
        console.error('Inspiration generation error:', error)
        return { error: 'Failed to generate inspirations' }
    }
}