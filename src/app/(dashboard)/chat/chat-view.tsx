'use client'

import { Input } from '@/components/ui/input'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Send, Bot, ChevronDown } from 'lucide-react'
import { LoadingButton } from '@/components/loading-button'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { reportError } from '@/lib/report-error'
import { getInitials } from '@/lib/user-display'
import { toast } from 'sonner'

import { getChatMessages, getEntryById } from './actions'

type ChatMessage = {
    id: string
    role: 'user' | 'assistant'
    content: string
}

type ChatViewProps = {
    /** The user's name for the AI companion (Settings → AI Preferences). */
    aiName: string
}

export const ChatView = ({ aiName }: ChatViewProps) => {
    const aiInitials = getInitials(aiName)
    const searchParams = useSearchParams()
    const router = useRouter()
    const entryId = searchParams.get('entryId')
    // The chat id lives in the URL; until it's there (first visit) it's empty and
    // the effect below adds a fresh one.
    const chatId = searchParams.get('chatId') ?? ''
    const [isPrivate, setIsPrivate] = useState(false)
    const [entryTitle, setEntryTitle] = useState<string | null>(null)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [isInitialized, setIsInitialized] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const { control, handleSubmit, register, reset } = useForm<{ message: string }>({
        defaultValues: { message: '' },
    })
    const input = useWatch({ control, name: 'message' })
    const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set())
    const [truncatedMessages, setTruncatedMessages] = useState<Set<string>>(new Set())

    const scrollRef = useRef<HTMLDivElement>(null)
    const hasInitialized = useRef(false)

    // Toggle message expansion
    const toggleMessageExpansion = (messageId: string) => {
        setExpandedMessages(prev => {
            const newSet = new Set(prev)
            if (newSet.has(messageId)) {
                newSet.delete(messageId)
            } else {
                newSet.add(messageId)
            }
            return newSet
        })
    }

    // Function to send a message to the API
    const sendMessage = async (messageContent: string, isInitialGreeting = false, providedChatId?: string) => {
        setIsLoading(true)

        const userMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'user',
            content: messageContent
        }

        // Only add user message to UI if it's not the initial greeting
        if (!isInitialGreeting) {
            setMessages((prev) => [...prev, userMessage])
        }

        try {
            // Use provided chatId or fall back to state, and validate it's not empty
            const activeChatId = providedChatId || chatId
            if (!activeChatId) {
                reportError(new Error('Cannot send message: chatId is empty'), {
                    action: 'chat.send',
                })
                return
            }

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chatId: activeChatId,
                    entryId,
                    isPrivate,
                    message: userMessage
                })
            })
            if (!res.ok) {
                // The route reports its own failures to Sentry.
                const failure = await res.json().catch(() => null)
                toast.error(failure?.error ?? `${aiName} couldn't reply right now. Please try again.`)
                return
            }
            const data = await res.json()
            if (data?.assistantMessage) {
                setMessages((prev) => [...prev, data.assistantMessage])
            }
        } catch (error) {
            reportError(error, { action: 'chat.send' })
            toast.error(`Couldn't reach ${aiName}. Check your connection and try again.`)
        } finally {
            setIsLoading(false)
        }
    }

    // Initialize chatId and load initial messages + entry title
    useEffect(() => {
        const id = searchParams.get('chatId')

        // No chat id yet: put a new one in the URL. This effect re-runs once the
        // URL updates, and loads the (empty) chat then.
        if (!id) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('chatId', crypto.randomUUID())
            router.replace(`/chat?${params.toString()}`)
            return
        }

        Promise.all([
            getChatMessages(id),
            entryId ? getEntryById(entryId) : Promise.resolve(null)
        ]).then(([msgs, entry]) => {
            if (msgs && msgs.length > 0) {
                setMessages(msgs)
            } else if (entry && entryId && !hasInitialized.current) {
                // Add entry content as first user message
                const entryMessage: ChatMessage = {
                    id: crypto.randomUUID(),
                    role: 'user',
                    content: entry.content
                }
                setMessages([entryMessage])

                // Then send the initial greeting to get AI response
                // Pass the chatId directly to avoid state timing issues
                // Guard with ref to prevent duplicate calls in React Strict Mode
                hasInitialized.current = true
                sendMessage(`I want to talk about my journal entry titled "${entry.title}"`, true, id)
            }
            if (entry) setEntryTitle(entry.title)
            setIsInitialized(true)
        })
    }, [searchParams, router, entryId])

    // Scroll to bottom on new messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages, isLoading])

    // Submit message handler
    const onSubmit = async ({ message }: { message: string }) => {
        if (!message.trim() || isLoading) return

        reset()
        await sendMessage(message)
    }

    if (!chatId || !isInitialized) return null

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Chat with {aiName}</h1>
                    {entryTitle && (
                        <p className="text-sm text-muted-foreground mt-1">
                            Discussing: <span className="font-medium">{entryTitle}</span>
                        </p>
                    )}
                </div>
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
                            {messages.length === 0 && !isLoading && (
                                <div className="text-center text-muted-foreground py-12">
                                    <Bot className="mx-auto h-12 w-12 mb-4 opacity-50" />
                                    <p>
                                        Hello! I&apos;m {aiName}.{' '}
                                        {entryTitle
                                            ? `Let's talk about "${entryTitle}".`
                                            : 'How are you feeling today?'}
                                    </p>
                                    {isPrivate && (
                                        <p className="text-xs text-muted-foreground mt-2">
                                            (Private Mode: Chat will not be saved)
                                        </p>
                                    )}
                                </div>
                            )}

                            {messages.map((m) => {
                                const isExpanded = expandedMessages.has(m.id)
                                const isUserMessage = m.role === 'user'
                                const isTruncated = truncatedMessages.has(m.id)

                                return (
                                    <div
                                        key={m.id}
                                        className={`flex gap-3 ${isUserMessage ? 'justify-end' : 'justify-start'}`}
                                    >
                                        {m.role === 'assistant' && (
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback>{aiInitials}</AvatarFallback>
                                            </Avatar>
                                        )}
                                        <div
                                            className={`rounded-lg px-4 py-2 max-w-[80%] ${isUserMessage
                                                ? 'bg-primary text-primary-foreground cursor-pointer'
                                                : 'bg-muted'
                                                }`}
                                            onClick={() => isUserMessage && toggleMessageExpansion(m.id)}
                                        >
                                            <div
                                                ref={(el) => {
                                                    if (el && isUserMessage && !isExpanded) {
                                                        // Check if content is actually being clamped
                                                        const isClamped = el.scrollHeight > el.clientHeight
                                                        if (isClamped && !isTruncated) {
                                                            setTruncatedMessages(prev => new Set(prev).add(m.id))
                                                        } else if (!isClamped && isTruncated) {
                                                            setTruncatedMessages(prev => {
                                                                const newSet = new Set(prev)
                                                                newSet.delete(m.id)
                                                                return newSet
                                                            })
                                                        }
                                                    }
                                                }}
                                                className={`text-sm whitespace-pre-wrap prose prose-sm dark:prose-invert ${isUserMessage && !isExpanded ? 'line-clamp-4' : ''
                                                    }`}
                                                dangerouslySetInnerHTML={{ __html: m.content }}
                                            />
                                            {isUserMessage && !isExpanded && isTruncated && (
                                                <div className="flex items-center justify-center mt-1 text-xs opacity-70">
                                                    <ChevronDown className="h-3 w-3" />
                                                    <span className="ml-1">Click to expand</span>
                                                </div>
                                            )}
                                        </div>
                                        {m.role === 'user' && (
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback>Me</AvatarFallback>
                                            </Avatar>
                                        )}
                                    </div>
                                )
                            })}

                            {/* Loading indicator */}
                            {isLoading && (
                                <div className="flex gap-3 justify-start">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback>{aiInitials}</AvatarFallback>
                                    </Avatar>
                                    <div className="rounded-lg px-4 py-2 bg-muted">
                                        <div className="flex gap-1 items-center">
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>

                <CardFooter className="p-4 pt-0">
                    <form onSubmit={handleSubmit(onSubmit)} className="flex w-full gap-2">
                        <Input
                            aria-label="Message"
                            autoComplete="off"
                            {...register('message')}
                            placeholder="Type your message..."
                            className="flex-1"
                            disabled={isLoading}
                        />
                        <LoadingButton
                            type="submit"
                            loading={isLoading}
                            disabled={!input.trim()}
                            icon={<Send className="h-4 w-4" />}
                        >
                            <span className="sr-only">Send</span>
                        </LoadingButton>
                    </form>
                </CardFooter>
            </Card>
        </div>
    )
}