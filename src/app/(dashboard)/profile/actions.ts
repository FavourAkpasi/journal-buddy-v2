'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Not authenticated' }
    }

    const fullName = formData.get('fullName') as string
    const age = formData.get('age') as string
    const hobbies = formData.get('hobbies') as string

    // Update auth metadata (optional, but good for sync)
    await supabase.auth.updateUser({
        data: { full_name: fullName }
    })

    // Update profiles table
    const { error } = await supabase
        .from('profiles')
        .update({
            full_name: fullName,
            preferences: {
                age: age ? parseInt(age) : null,
                hobbies: hobbies ? hobbies.split(',').map(h => h.trim()) : []
            },
            updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/profile')
    return { success: 'Profile updated successfully' }
}
