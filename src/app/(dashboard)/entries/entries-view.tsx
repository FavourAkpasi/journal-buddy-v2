'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MessageSquare } from 'lucide-react'
import { DeleteEntryButton } from './delete-button'
import { ViewToggle } from '@/components/view-toggle'

type ViewMode = 'grid' | 'list'

export function EntriesClient({ entries }: { entries: any[] }) {
    const [view, setView] = useState<ViewMode>('grid')

    // Load view preference from localStorage
    useEffect(() => {
        const savedView = localStorage.getItem('entries-view') as ViewMode
        if (savedView) {
            setView(savedView)
        }
    }, [])

    // Save view preference to localStorage
    const handleViewChange = (newView: ViewMode) => {
        setView(newView)
        localStorage.setItem('entries-view', newView)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">My Entries</h1>
                <div className="flex items-center gap-3">
                    <ViewToggle view={view} onViewChange={handleViewChange} />
                    <Link href="/">
                        <Button>New Entry</Button>
                    </Link>
                </div>
            </div>

            {entries.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                    No entries yet. Start writing!
                </div>
            ) : view === 'list' ? (
                <div className="space-y-3">
                    {entries.map((entry) => (
                        <Link href={`/entries/${entry.id}`} key={entry.id} className="block">
                            <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-xl font-semibold">
                                        {entry.title}
                                    </CardTitle>
                                    <span className="text-sm text-muted-foreground">
                                        {format(new Date(entry.created_at), 'MMM d, yyyy')}
                                    </span>
                                </CardHeader>
                                <CardContent>
                                    <div
                                        className="text-sm text-muted-foreground line-clamp-2 prose prose-sm dark:prose-invert max-w-none"
                                        dangerouslySetInnerHTML={{ __html: entry.content }}
                                    />
                                </CardContent>
                                <CardFooter className="flex justify-end gap-2 pt-0" onClick={(e) => e.preventDefault()}>
                                    <Link href={`/chat?entryId=${entry.id}`}>
                                        <Button variant="ghost" size="sm">
                                            <MessageSquare className="h-4 w-4 mr-2" />
                                            Chat
                                        </Button>
                                    </Link>
                                    <Link href={`/entries/${entry.id}/edit`}>
                                        <Button variant="ghost" size="sm">
                                            Edit
                                        </Button>
                                    </Link>
                                    <DeleteEntryButton id={entry.id} title={entry.title} />
                                </CardFooter>
                            </Card>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {entries.map((entry) => (
                        <Link href={`/entries/${entry.id}`} key={entry.id} className="block h-full">
                            <Card className="flex flex-col h-full hover:bg-accent/50 transition-colors cursor-pointer">
                                <CardHeader>
                                    <CardTitle className="line-clamp-1">{entry.title}</CardTitle>
                                    <span className="text-xs text-muted-foreground">
                                        {format(new Date(entry.created_at), 'MMM d, yyyy')}
                                    </span>
                                </CardHeader>
                                <CardContent className="flex-1">
                                    <div
                                        className="text-sm text-muted-foreground line-clamp-3 prose prose-sm dark:prose-invert max-w-none"
                                        dangerouslySetInnerHTML={{ __html: entry.content }}
                                    />
                                </CardContent>
                                <CardFooter className="flex justify-end gap-2 pt-4 mt-auto" onClick={(e) => e.preventDefault()}>
                                    <Link href={`/chat?entryId=${entry.id}`}>
                                        <Button variant="ghost" size="icon" title="Chat about this entry">
                                            <MessageSquare className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                    <Link href={`/entries/${entry.id}/edit`}>
                                        <Button variant="ghost" size="sm">
                                            Edit
                                        </Button>
                                    </Link>
                                    <DeleteEntryButton id={entry.id} title={entry.title} />
                                </CardFooter>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}
