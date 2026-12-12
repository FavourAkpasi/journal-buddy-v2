'use server'

import { getAuthUser } from '@/lib/supabase/auth'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ChatSummary, Message } from '@/types/database'

type ChatWithMessages = {
    id: string
    title: string
    created_at: string
    updated_at: string
    messages: Pick<Message, 'content' | 'created_at' | 'role'>[] | null
}

export async function getAllChats(): Promise<ChatSummary[]> {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) return []

    // Get all chats with their message count and last message
    const { data: chats } = await supabase
        .from('chats')
        .select(`
            id,
            title,
            created_at,
            updated_at,
            messages (
                content,
                created_at,
                role
            )
        `)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

    // Transform the data to include message count and last message
    const transformedChats = (chats as ChatWithMessages[] | null)?.map((chat) => {
        const messages = chat.messages || []
        const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null

        return {
            id: chat.id,
            title: chat.title,
            created_at: chat.created_at,
            updated_at: chat.updated_at,
            messageCount: messages.length,
            lastMessage: lastMessage?.content || null,
            lastMessageTime: lastMessage?.created_at || chat.created_at,
        }
    })

    return transformedChats || []
}

export async function deleteChat(chatId: string) {
    const [supabase, user] = await Promise.all([
      createClient(),
      getAuthUser(),
    ])

    if (!user) {
        return { error: 'Not authenticated' }
    }

    // Delete chat (messages will be cascade deleted)
    const { error } = await supabase
        .from('chats')
        .delete()
        .eq('id', chatId)
        .eq('user_id', user.id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/discussions')
    return { success: true }
}
