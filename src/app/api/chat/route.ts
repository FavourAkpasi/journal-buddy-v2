import { createClient } from '@/lib/supabase/server'
import { google } from '@ai-sdk/google'
import { streamText, embed } from 'ai'
import fs from 'fs'
import path from 'path'

export const maxDuration = 30

function logToFile(message: string) {
    const logPath = path.join(process.cwd(), 'chat-debug.log')
    fs.appendFileSync(logPath, new Date().toISOString() + ': ' + message + '\n')
}

export async function POST(req: Request) {
    const { messages, chatId, entryId, isPrivate } = await req.json()
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return new Response('Unauthorized', { status: 401 })
    }

    // Get the last message content
    const lastMessage = messages[messages.length - 1].content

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
        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004') as any,
            value: lastMessage,
        })

        const { data: documents } = await supabase.rpc('match_documents', {
            query_embedding: embedding,
            match_threshold: 0.5,
            match_count: 5,
        })

        context = documents
            ?.map((doc: any) => `Title: ${doc.title}\nContent: ${doc.content}`)
            .join('\n\n') || ''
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

        // Check if chat exists (if insert failed due to conflict)
        // Actually, if conflict, it exists.
        // But we need to be sure before inserting message.
        // Let's assume it exists if insert failed with 23505 (unique violation).

        // Save user message
        const { error: msgError } = await supabase.from('messages').insert({
            chat_id: chatId,
            role: 'user',
            content: lastMessage,
        })
        if (msgError) logToFile(`Error saving user message (pre-stream): ${JSON.stringify(msgError)}`)
        else logToFile('User message saved successfully')
    }

    const result = await streamText({
        model: google('gemini-1.5-pro-latest') as any,
        system: systemPrompt,
        messages,
        onFinish: async ({ text }) => {
            if (isPrivate) return

            console.log('onFinish called. Text length:', text.length)

            // Save assistant message
            const { error: msgError2 } = await supabase.from('messages').insert({
                chat_id: chatId,
                role: 'assistant',
                content: text,
            })
            if (msgError2) console.error('Error saving assistant message:', msgError2)
        },
    })

    return result.toDataStreamResponse()
}
