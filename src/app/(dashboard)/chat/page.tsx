'use client'

import { useChat } from 'ai/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Send, Bot, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useSearchParams, useRouter } from 'next/navigation'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

import { getChatMessages } from './actions'

export default function ChatPage() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const entryId = searchParams.get('entryId')
    const [chatId, setChatId] = useState<string>('')
    const [isPrivate, setIsPrivate] = useState(false)

    const { messages, input, handleInputChange, handleSubmit, isLoading, setMessages } = useChat({
        body: {
            chatId,
            entryId,
            isPrivate,
        },
        // Optional: Load initial messages if we were to fetch them
    })

    useEffect(() => {
        // Initialize chatId from URL or generate new one
        const id = searchParams.get('chatId') || crypto.randomUUID()
        setChatId(id)

        // Update URL if not present
        if (!searchParams.get('chatId')) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('chatId', id)
            router.replace(`/chat?${params.toString()}`)
        }

        // Load existing messages
        if (id) {
            getChatMessages(id).then((msgs) => {
                if (msgs && msgs.length > 0) {
                    setMessages(msgs as any)
                }
            })
        }
    }, [searchParams, router, setMessages])

    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages])

    if (!chatId) return null // Wait for hydration

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Chat with JournalBuddy</h1>
                <div className="flex items-center space-x-2">
                    <Switch
                        id="private-mode"
                        checked={isPrivate}
                        onCheckedChange={setIsPrivate}
                    />
                    <Label htmlFor="private-mode">Private Mode</Label>
                </div>
            </div>

            <Card className="flex-1 flex flex-col overflow-hidden">
                <CardContent className="flex-1 p-4 overflow-hidden">
                    <ScrollArea className="h-full pr-4" ref={scrollRef}>
                        <div className="space-y-4">
                            {messages.length === 0 && (
                                <div className="text-center text-muted-foreground py-12">
                                    <Bot className="mx-auto h-12 w-12 mb-4 opacity-50" />
                                    <p>Hello! I'm JournalBuddy. How are you feeling today?</p>
                                    {isPrivate && <p className="text-xs text-muted-foreground mt-2">(Private Mode: Chat will not be saved)</p>}
                                </div>
                            )}
                            {messages.map((m) => (
                                <div
                                    key={m.id}
                                    className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'
                                        }`}
                                >
                                    {m.role === 'assistant' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>JB</AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div
                                        className={`rounded-lg px-4 py-2 max-w-[80%] ${m.role === 'user'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted'
                                            }`}
                                    >
                                        <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                                    </div>
                                    {m.role === 'user' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback>Me</AvatarFallback>
                                        </Avatar>
                                    )}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex gap-3 justify-start">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback>JB</AvatarFallback>
                                    </Avatar>
                                    <div className="bg-muted rounded-lg px-4 py-2">
                                        <div className="flex gap-1">
                                            <span className="animate-bounce">.</span>
                                            <span className="animate-bounce delay-100">.</span>
                                            <span className="animate-bounce delay-200">.</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
                <CardFooter className="p-4 pt-0">
                    <form onSubmit={handleSubmit} className="flex w-full gap-2">
                        <Input
                            value={input}
                            onChange={handleInputChange}
                            placeholder="Type your message..."
                            className="flex-1"
                        />
                        <Button type="submit" disabled={isLoading || !input.trim()}>
                            <Send className="h-4 w-4" />
                            <span className="sr-only">Send</span>
                        </Button>
                    </form>
                </CardFooter>
            </Card>
        </div>
    )
}
