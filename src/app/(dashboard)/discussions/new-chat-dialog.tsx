'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PlusCircle, MessageSquare, Book } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { EntrySummary } from '@/types/database'

export function NewChatDialog({ entries }: { entries: EntrySummary[] }) {
    const [open, setOpen] = useState(false)
    const router = useRouter()

    function startGeneralChat() {
        const newChatId = crypto.randomUUID()
        router.push(`/chat?chatId=${newChatId}`)
        setOpen(false)
    }

    function startChatAboutEntry(entryId: string) {
        const newChatId = crypto.randomUUID()
        router.push(`/chat?chatId=${newChatId}&entryId=${entryId}`)
        setOpen(false)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Start New Chat
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Start a New Chat</DialogTitle>
                    <DialogDescription>
                        Choose how you&apos;d like to start your conversation with JournalBuddy
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Card
                        className="cursor-pointer hover:bg-accent transition-colors"
                        onClick={startGeneralChat}
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <MessageSquare className="h-5 w-5" />
                                General Chat
                            </CardTitle>
                            <CardDescription>
                                Start a new conversation about anything on your mind
                            </CardDescription>
                        </CardHeader>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Book className="h-5 w-5" />
                                Chat About an Entry
                            </CardTitle>
                            <CardDescription>
                                Select an entry to discuss with JournalBuddy
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[300px] pr-4">
                                <div className="space-y-2">
                                    {entries.length === 0 ? (
                                        <p className="text-sm text-muted-foreground text-center py-8">
                                            No entries yet. Create your first entry to chat about it!
                                        </p>
                                    ) : (
                                        entries.map((entry) => (
                                            <div
                                                key={entry.id}
                                                className="p-3 rounded-lg border hover:bg-accent cursor-pointer transition-colors"
                                                onClick={() => startChatAboutEntry(entry.id)}
                                            >
                                                <p className="font-medium text-sm">{entry.title}</p>
                                                <p className="text-xs text-muted-foreground line-clamp-1">
                                                    {new Date(entry.created_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </div>
            </DialogContent>
        </Dialog>
    )
}
