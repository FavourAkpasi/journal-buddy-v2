'use client'

import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MessageSquare } from 'lucide-react'
import { DeleteChatButton } from './delete-chat-button'
import { ViewToggle } from '@/components/view-toggle'
import { NewChatDialog } from './new-chat-dialog'

type ViewMode = 'grid' | 'list'

export function DiscussionsClient({ chats, entries }: { chats: any[]; entries: any[] }) {
    const [view, setView] = useState<ViewMode>('grid')

    // Load view preference from localStorage
    useEffect(() => {
        const savedView = localStorage.getItem('discussions-view') as ViewMode
        if (savedView) {
            setView(savedView)
        }
    }, [])

    // Save view preference to localStorage
    const handleViewChange = (newView: ViewMode) => {
        setView(newView)
        localStorage.setItem('discussions-view', newView)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Discussions</h1>
                <div className="flex items-center gap-3">
                    <ViewToggle view={view} onViewChange={handleViewChange} />
                    <NewChatDialog entries={entries} />
                </div>
            </div>

            {chats.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                    No discussions yet. Start a new chat!
                </div>
            ) : view === 'list' ? (
                <div className="space-y-3">
                    {chats.map((chat) => (
                        <Card key={chat.id} className="hover:bg-accent/50 transition-colors">
                            <div className="flex items-center justify-between p-6">
                                <div className="flex-1 min-w-0 mr-4">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="text-lg font-semibold truncate">{chat.title}</h3>
                                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                                            {format(new Date(chat.lastMessageTime), 'PPP')}
                                        </span>
                                    </div>
                                    {chat.lastMessage ? (
                                        <p className="line-clamp-1 text-sm text-muted-foreground">
                                            {chat.lastMessage}
                                        </p>
                                    ) : (
                                        <p className="text-sm text-muted-foreground italic">
                                            No messages yet
                                        </p>
                                    )}
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {chat.messageCount} {chat.messageCount === 1 ? 'message' : 'messages'}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Link href={`/chat?chatId=${chat.id}`}>
                                        <Button variant="ghost" size="sm">
                                            <MessageSquare className="mr-2 h-4 w-4" />
                                            Continue
                                        </Button>
                                    </Link>
                                    <DeleteChatButton id={chat.id} title={chat.title} />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {chats.map((chat) => (
                        <Card key={chat.id} className="flex flex-col">
                            <CardHeader>
                                <CardTitle className="line-clamp-1">{chat.title}</CardTitle>
                                <div className="text-xs text-muted-foreground">
                                    {format(new Date(chat.lastMessageTime), 'PPP')}
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1">
                                {chat.lastMessage ? (
                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                        {chat.lastMessage}
                                    </p>
                                ) : (
                                    <p className="text-sm text-muted-foreground italic">
                                        No messages yet
                                    </p>
                                )}
                                <div className="mt-2 text-xs text-muted-foreground">
                                    {chat.messageCount} {chat.messageCount === 1 ? 'message' : 'messages'}
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-between">
                                <Link href={`/chat?chatId=${chat.id}`}>
                                    <Button variant="ghost" size="sm">
                                        <MessageSquare className="mr-2 h-4 w-4" />
                                        Continue
                                    </Button>
                                </Link>
                                <DeleteChatButton id={chat.id} title={chat.title} />
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
