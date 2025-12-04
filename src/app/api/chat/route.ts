import { createClient } from '@/lib/supabase/server'
import { embed, generateText } from 'ai'
import { google } from '@ai-sdk/google'
import fs from 'fs'
import path from 'path'

export const maxDuration = 30

function logToFile(message: string) {
    const logPath = path.join(process.cwd(), 'chat-debug.log')
    fs.appendFileSync(logPath, new Date().toISOString() + ': ' + message + '\n')
}

export async function POST(req: Request) {
    const { message, chatId, entryId, isPrivate } = await req.json()
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return new Response('Unauthorized', { status: 401 })
    }

    const userMessage = message.content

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
            const { embedding } = await embed({
                model: google.textEmbeddingModel('text-embedding-004') as any,
                value: userMessage,
            })

            const { data: documents } = await supabase.rpc('match_documents', {
                query_embedding: embedding,
                match_threshold: 0.5,
                match_count: 5,
            })

            context = documents
                ?.map((doc: any) => `Title: ${doc.title}\nContent: ${doc.content}`)
                .join('\n\n') || ''
        } catch (error) {
            logToFile(`RAG search error: ${JSON.stringify(error)}`)
        }
    }

    const systemPrompt = `You are JournalBuddy, a friendly and empathetic AI journaling companion. 
  You are talking to the user about their journal entries and feelings.
  
  Here is some context from the user's journal that might be relevant:
  ${context || 'No relevant past entries found.'}
  
  Instructions:
  - Be supportive, non-judgmental, and encouraging.
  - Use the provided context to make connections.
  - Keep your responses concise and conversational.
  - Always introduce yourself as "JournalBuddy" if asked.
  `

    logToFile(`Chat POST request: chatId=${chatId}, entryId=${entryId}, isPrivate=${isPrivate}`)

    // Save user message immediately if not private
    if (!isPrivate) {
        // Ensure chat exists
        const { error: chatError } = await supabase
            .from('chats')
            .insert({ id: chatId, user_id: user.id, title: 'New Chat' })
            .select()
            .single()

        if (chatError && chatError.code !== '23505') logToFile(`Chat insert error: ${JSON.stringify(chatError)}`)

        // Save user message
        const { error: msgError } = await supabase.from('messages').insert({
            chat_id: chatId,
            role: 'user',
            content: userMessage,
        })
        if (msgError) logToFile(`Error saving user message: ${JSON.stringify(msgError)}`)
        else logToFile('User message saved successfully')
    }

    // Debug logs
    console.log("------------------------------------------------");
    console.log("Chat API - Checking Key:", !!process.env.GOOGLE_GENERATIVE_AI_API_KEY);
    console.log("------------------------------------------------");

    try {
        // FIX: Use Vercel AI SDK instead of @google/generative-ai
        const { text: assistantMessage } = await generateText({
            model: google('gemini-2.5-flash'),
            system: systemPrompt,
            prompt: userMessage,
        })

        logToFile(`Assistant response generated. Length: ${assistantMessage.length}`)

        // Save assistant message if not private
        if (!isPrivate) {
            const { error: msgError2 } = await supabase.from('messages').insert({
                chat_id: chatId,
                role: 'assistant',
                content: assistantMessage,
            })
            if (msgError2) {
                logToFile(`Error saving assistant message: ${JSON.stringify(msgError2)}`)
            } else {
                logToFile('Assistant message saved successfully')
            }
        }

        return Response.json({
            assistantMessage: {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: assistantMessage
            }
        })
    } catch (error: any) {
        logToFile(`Error generating response: ${JSON.stringify(error)}`)
        return Response.json({ error: error.message }, { status: 500 })
    }
}
