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
    return data || []
}
