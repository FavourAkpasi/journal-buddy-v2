"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import { Markdown } from "@/components/markdown"
import { cn } from "@/lib/utils"

import type { ChatMessage } from "./data"

type ChatMessageBubbleProps = { message: ChatMessage }

type UserMessageTextProps = { content: string }

/**
 * What the user typed (or the entry a chat opened with), as plain text.
 * Clamped to four lines, with a button to expand when the clamp hides text.
 */
const UserMessageText = ({ content }: UserMessageTextProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isClamped, setIsClamped] = useState(false)

  // Measure whether the clamp actually hides text, so short messages get no
  // button. Only measured while collapsed — expanded text is never clamped.
  const measureClamp = (element: HTMLParagraphElement | null) => {
    if (!element || isExpanded) return
    setIsClamped(element.scrollHeight > element.clientHeight)
  }

  return (
    <>
      <p
        ref={measureClamp}
        className={cn(
          "text-sm whitespace-pre-wrap",
          !isExpanded && "line-clamp-4"
        )}
      >
        {content}
      </p>
      {isClamped && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
          className="mt-1 flex w-full items-center justify-center gap-1 text-xs opacity-70 hover:opacity-100 focus-visible:opacity-100"
        >
          {isExpanded ? (
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          )}
          {isExpanded ? "Show less" : "Show more"}
        </button>
      )}
    </>
  )
}

/**
 * One chat message. Never rendered as raw HTML: the user's messages are plain
 * text, and the AI's replies are Markdown through the safe `Markdown`
 * component.
 */
export const ChatMessageBubble = ({ message }: ChatMessageBubbleProps) => {
  const isUserMessage = message.role === "user"

  return (
    <div
      className={cn(
        "max-w-[80%] rounded-lg px-4 py-2",
        isUserMessage ? "bg-primary text-primary-foreground" : "bg-muted"
      )}
    >
      {isUserMessage ? (
        <UserMessageText content={message.content} />
      ) : (
        <Markdown>{message.content}</Markdown>
      )}
    </div>
  )
}
