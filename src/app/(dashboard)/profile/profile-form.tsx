'use client'

import { SubmitButton } from '@/components/loading-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { updateProfile } from './actions'
import { toast } from 'sonner'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/types/database'

export function ProfileForm({ user, profile }: { user: User; profile: Profile | null }) {
    async function onSubmit(formData: FormData) {
        const result = await updateProfile(formData)

        if (result.error) {
            toast.error(result.error)
        } else {
            toast.success(result.success)
        }
    }

    return (
        <form action={onSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={user.email} disabled />
            </div>

            <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                    id="fullName"
                    name="fullName"
                    defaultValue={profile?.full_name || ''}
                    placeholder="John Doe"
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="age">Age</Label>
                <Input
                    id="age"
                    name="age"
                    type="number"
                    defaultValue={profile?.preferences?.age || ''}
                    placeholder="25"
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="hobbies">Hobbies (comma separated)</Label>
                <Input
                    id="hobbies"
                    name="hobbies"
                    defaultValue={profile?.preferences?.hobbies?.join(', ') || ''}
                    placeholder="Reading, Coding, Hiking"
                />
            </div>

            <SubmitButton>Save Changes</SubmitButton>
        </form>
    )
}
