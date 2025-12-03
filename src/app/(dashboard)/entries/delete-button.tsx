'use client'

import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { deleteEntry } from './actions'
import { toast } from 'sonner'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export function DeleteEntryButton({ id }: { id: string }) {
    const [isDeleting, setIsDeleting] = useState(false)

    async function onDelete() {
        if (!confirm('Are you sure you want to delete this entry?')) return

        setIsDeleting(true)
        const result = await deleteEntry(id)
        setIsDeleting(false)

        if (result.error) {
            toast.error(result.error)
        } else {
            toast.success(result.success)
        }
    }

    return (
        <Button variant="ghost" size="sm" onClick={onDelete} disabled={isDeleting} className="text-destructive hover:text-destructive hover:bg-destructive/10">
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
    )
}
