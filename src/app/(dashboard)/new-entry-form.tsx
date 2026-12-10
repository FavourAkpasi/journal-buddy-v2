'use client'

import { useState } from 'react'
import { SubmitButton } from '@/components/loading-button'
import { Input } from '@/components/ui/input'
import { Editor } from '@/components/editor'
import { createEntry } from './actions'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export function NewEntryForm() {
    const [content, setContent] = useState('')
    const [plainText, setPlainText] = useState('')
    const router = useRouter()

    async function onSubmit(formData: FormData) {
        if (!content || content === '<p></p>') {
            toast.error('Please write something in your journal entry')
            return
        }

        formData.append('content', content)
        formData.append('plainText', plainText)

        const result = await createEntry(formData)

        if (result.error) {
            toast.error(result.error)
        } else {
            toast.success(result.success)
            // Reset form
            setContent('')
            setPlainText('')
            // Redirect to the new entry view
            if (result.entryId) {
                router.push(`/entries/${result.entryId}`)
            }
        }
    }

    return (
        <form action={onSubmit} className="space-y-4 max-w-3xl mx-auto">
            <div className="space-y-2">
                <Input
                    name="title"
                    placeholder="Entry Title (e.g., A Day at the Park)"
                    className="text-lg font-semibold"
                    required
                />
            </div>

            <div className="min-h-[400px]">
                <Editor
                    content={content}
                    onChange={(html, text) => {
                        setContent(html)
                        setPlainText(text)
                    }}
                />
            </div>

            <div className="flex justify-end">
                <SubmitButton disabled={!content || content === '<p></p>'} size="lg">
                    Save Entry
                </SubmitButton>
            </div>
        </form>
    )
}
