"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

import { cn } from "@/lib/utils"

import type { ChatMessage } from "./data"

type ChatMessageBubbleProps = { message: ChatMessage }

/**
 * One chat message, rendered as plain text — never as HTML, since messages
 * hold whatever the user typed and whatever the model returned. Long user
 * messages are clamped to four lines with a button to expand them.
 */
export const ChatMessageBubble = ({ message }: ChatMessageBubbleProps) => {
  const isUserMessage = message.role === "user"
  const [isExpanded, setIsExpanded] = useState(false)
  const [isClamped, setIsClamped] = useState(false)

  // Measure whether the clamp actually hides text, so short messages get no
  // button. Only measured while collapsed — expanded text is never clamped.
  const measureClamp = (element: HTMLParagraphElement | null) => {
    if (!element || !isUserMessage || isExpanded) return
    setIsClamped(element.scrollHeight > element.clientHeight)
  }

  return (
    <div
      className={cn(
        "max-w-[80%] rounded-lg px-4 py-2",
        isUserMessage ? "bg-primary text-primary-foreground" : "bg-muted"
      )}
    >
      <p
        ref={measureClamp}
        className={cn(
          "text-sm whitespace-pre-wrap",
          isUserMessage && !isExpanded && "line-clamp-4"
        )}
      >
        {message.content}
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
    </div>
  )
}
