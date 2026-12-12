import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { embedQuery } from '@/lib/ai/embeddings'
import { buildSystemPrompt } from '@/lib/ai/system-prompt'
import { resolveAiPreferences } from '@/lib/ai-preferences'
import { readPreferences } from '@/lib/supabase/preferences'
import { reportError } from '@/lib/report-error'
import type { MatchedDocument } from '@/types/database'

export const maxDuration = 30

export async function POST(req: Request) {
    const [{ message, chatId, entryId, isPrivate }, supabase, user] = await Promise.all([
        req.json(),
        createClient(),
        getAuthUser(),
    ])

    if (!user) {
        return new Response('Unauthorized', { status: 401 })
    }

    const userMessage = message.content
    // Started now, awaited after the journal search so the two run in parallel.
    const preferencesRequest = readPreferences(supabase, user.id)

    let context = ''

    // If entryId is provided, fetch that specific entry
    if (entryId) {
        const { data: entry } = await supabase
            .from('entries')
            .select('title, content')
            .eq('id', entryId)
            .eq('user_id', user.id)
            .single()

        if (entry) {
            context = `User is asking about a specific entry:\nTitle: ${entry.title}\nContent: ${entry.content}`
        }
    } else {
        // Otherwise, perform RAG search
        try {
            const embedding = await embedQuery(userMessage)

            const { data: documents } = await supabase.rpc('match_documents', {
                query_embedding: embedding,
                match_threshold: 0.5,
                match_count: 5,
            })

            context = documents
                ?.map((doc: MatchedDocument) => `Title: ${doc.title}\nContent: ${doc.content}`)
                .join('\n\n') || ''
        } catch (error) {
            // Answer without past entries rather than failing the chat.
            reportError(error, { action: 'chat.rag' })
        }
    }

    const { preferences, error: preferencesError } = await preferencesRequest
    if (preferencesError) {
        // Fall back to the default name rather than failing the chat.
        reportError(preferencesError, { action: 'chat.read_preferences' })
    }
    const { aiName, proactiveMode } = resolveAiPreferences(preferences)
    const systemPrompt = buildSystemPrompt({ aiName, proactiveMode, context })

    // Save user message immediately if not private
    if (!isPrivate) {
        // Ensure chat exists
        const { error: chatError } = await supabase
            .from('chats')
            .insert({ id: chatId, user_id: user.id, title: 'New Chat' })
            .select()
            .single()

        // 23505 = the chat already exists, which is expected after the first message.
        if (chatError && chatError.code !== '23505') {
            reportError(chatError, { action: 'chat.create' })
        }

        // Save user message
        const { error: msgError } = await supabase.from('messages').insert({
            chat_id: chatId,
            role: 'user',
            content: userMessage,
        })
        if (msgError) reportError(msgError, { action: 'chat.save_user_message' })
    }

    try {
        const { text: assistantMessage } = await generateText({
            model: google('gemini-2.5-flash'),
            system: systemPrompt,
            prompt: userMessage,
        })

        // Save assistant message if not private
        if (!isPrivate) {
            const { error: msgError2 } = await supabase.from('messages').insert({
                chat_id: chatId,
                role: 'assistant',
                content: assistantMessage,
            })
            if (msgError2) {
                reportError(msgError2, { action: 'chat.save_assistant_message' })
            }
        }

        return Response.json({
            assistantMessage: {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: assistantMessage
            }
        })
    } catch (error) {
        reportError(error, { action: 'chat.generate' })
        return Response.json(
            { error: `${aiName} couldn't reply right now. Please try again.` },
            { status: 500 }
        )
    }
}
