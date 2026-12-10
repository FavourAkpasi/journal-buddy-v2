'use client'

import { format } from 'date-fns'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { MessageSquare, Edit, ArrowLeft } from 'lucide-react'
import { DeleteEntryButton } from '../delete-button'

interface Entry {
    id: string
    title: string
    content: string
    created_at: string
    updated_at: string
}

export function EntryView({ entry }: { entry: Entry }) {
    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            {/* Header with back button */}
            <div className="flex items-center gap-4">
                <Link href="/entries">
                    <Button variant="ghost" size="sm">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Entries
                    </Button>
                </Link>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end">
                <div className="flex gap-2">
                    <Link href={`/chat?entryId=${entry.id}`}>
                        <Button variant="ghost"
                            size="sm">
                            <MessageSquare className=" h-4 w-4" />
                        </Button>
                    </Link>
                    <Link href={`/entries/${entry.id}/edit`}>
                        <Button variant="ghost"
                            size="sm">
                            <Edit className="h-4 w-4" />

                        </Button>
                    </Link>
                    <DeleteEntryButton id={entry.id} title={entry.title} redirectTo="/entries" />
                </div>

            </div>

            {/* Entry Card */}
            <Card>
                <CardHeader>
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold">{entry.title}</h1>
                        <p className="text-sm text-muted-foreground">
                            Created on {format(new Date(entry.created_at), 'PPP')}
                        </p>
                    </div>
                </CardHeader>
                <CardContent>
                    <div
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: entry.content }}
                    />
                </CardContent>
            </Card>


        </div>
    )
}
