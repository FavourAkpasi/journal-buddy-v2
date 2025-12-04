'use server'

import { createClient } from '@/lib/supabase/server'

export async function getChatMessages(chatId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return []

    const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true })

    console.log(`Fetched ${data?.length} messages for chat ${chatId}`)

    // Transform database messages to match useChat format
    return data?.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
    })) || []
}

export async function getEntryById(entryId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    const { data } = await supabase
        .from('entries')
        .select('id, title, content')
        .eq('id', entryId)
        .eq('user_id', user.id)
        .single()

    return data
}
