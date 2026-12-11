"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Bot, Send } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { LoadingButton } from "@/components/loading-button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { reportError } from "@/lib/report-error"
import { getInitials } from "@/lib/user-display"
import { cn } from "@/lib/utils"

import { ChatMessageBubble } from "./chat-message-bubble"
import type { ChatEntry, ChatMessage } from "./data"

type ChatViewProps = {
  chatId: string
  /** The user's name for the AI companion (Settings → AI Preferences). */
  aiName: string
  /** The entry this chat is about, if it was opened from one. */
  entry: ChatEntry | null
  /** The chat's saved messages (loaded on the server). */
  initialMessages: ChatMessage[]
}

type SendOptions = {
  /** Show the message in the chat. Off for the opening prompt about an entry. */
  show?: boolean
}

const openingPrompt = (entry: ChatEntry) =>
  `I want to talk about my journal entry titled "${entry.title}"`

export const ChatView = ({
  chatId,
  aiName,
  entry,
  initialMessages,
}: ChatViewProps) => {
  const aiInitials = getInitials(aiName)
  // A new chat about an entry opens with the entry itself, then asks the AI
  // about it (see the effect below).
  const opensWithEntry = initialMessages.length === 0 && entry !== null
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    opensWithEntry && entry
      ? [{ id: crypto.randomUUID(), role: "user", content: entry.text }]
      : initialMessages
  )
  const [isPrivate, setIsPrivate] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { control, handleSubmit, register, reset } = useForm<{
    message: string
  }>({
    defaultValues: { message: "" },
  })
  const input = useWatch({ control, name: "message" })

  const scrollRef = useRef<HTMLDivElement>(null)
  const hasOpened = useRef(false)

  const sendMessage = async (
    content: string,
    { show = true }: SendOptions = {}
  ) => {
    setIsLoading(true)

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    }
    if (show) {
      setMessages((prev) => [...prev, userMessage])
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId,
          entryId: entry?.id ?? null,
          isPrivate,
          message: userMessage,
        }),
      })
      if (!res.ok) {
        // The route reports its own failures to Sentry.
        const failure = await res.json().catch(() => null)
        toast.error(
          failure?.error ??
            `${aiName} couldn't reply right now. Please try again.`
        )
        return
      }
      const data = await res.json()
      if (data?.assistantMessage) {
        setMessages((prev) => [...prev, data.assistantMessage])
      }
    } catch (error) {
      reportError(error, { action: "chat.send" })
      toast.error(
        `Couldn't reach ${aiName}. Check your connection and try again.`
      )
    } finally {
      setIsLoading(false)
    }
  }

  const openChatAboutEntry = useEffectEvent(() => {
    if (!opensWithEntry || !entry || hasOpened.current) return
    // The ref survives Strict Mode's remount, so the prompt is sent once.
    hasOpened.current = true
    void sendMessage(openingPrompt(entry), { show: false })
  })

  // Ask the AI about the entry once, when a new chat about it mounts.
  useEffect(() => {
    openChatAboutEntry()
  }, [])

  // Keep the newest message in view: a DOM sync, so it belongs in an effect.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const onSubmit = async ({ message }: { message: string }) => {
    if (!message.trim() || isLoading) return

    reset()
    await sendMessage(message)
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Chat with {aiName}</h1>
          {entry && (
            <p className="mt-1 text-sm text-muted-foreground">
              Discussing: <span className="font-medium">{entry.title}</span>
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

      <Card className="flex flex-1 flex-col overflow-hidden">
        <CardContent className="flex-1 overflow-hidden p-4">
          <ScrollArea className="h-full pr-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.length === 0 && !isLoading && (
                <div className="py-12 text-center text-muted-foreground">
                  <Bot className="mx-auto mb-4 h-12 w-12 opacity-50" />
                  <p>
                    Hello! I&apos;m {aiName}.{" "}
                    {entry
                      ? `Let's talk about "${entry.title}".`
                      : "How are you feeling today?"}
                  </p>
                  {isPrivate && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      (Private Mode: Chat will not be saved)
                    </p>
                  )}
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-3",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {message.role === "assistant" && (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>{aiInitials}</AvatarFallback>
                    </Avatar>
                  )}
                  <ChatMessageBubble message={message} />
                  {message.role === "user" && (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>Me</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{aiInitials}</AvatarFallback>
                  </Avatar>
                  <div className="rounded-lg bg-muted px-4 py-2">
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                      <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                      <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>

        <CardFooter className="p-4 pt-0">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex w-full gap-2"
          >
            <Input
              aria-label="Message"
              autoComplete="off"
              {...register("message")}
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
