"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { ArrowUp } from "lucide-react"

import { cn } from "@/lib/utils"

import {
  advance,
  frameAt,
  MAP_HEIGHT,
  MAP_WIDTH,
  START,
  STILL,
  TICK_MS,
  type Message,
  type NodeFrame,
} from "./memory-demo-script"

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

const subscribeToMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false
  )

const Avatar = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "grid shrink-0 place-items-center rounded-full bg-stone-900 font-serif text-amber-400 dark:bg-stone-800 dark:ring-1 dark:ring-amber-400/40",
      className
    )}
  >
    J
  </span>
)

type BubbleProps = { message: Message; animate?: boolean }

const Bubble = ({ message, animate = false }: BubbleProps) => {
  const fromUser = message.role === "user"
  return (
    <div
      className={cn(
        "max-w-[82%] border px-3.5 py-2 text-sm leading-relaxed",
        fromUser
          ? "origin-bottom-right self-end rounded-2xl rounded-br-sm border-foreground bg-foreground text-background"
          : "origin-bottom-left self-start rounded-2xl rounded-bl-sm bg-card text-card-foreground",
        animate && "animate-pop motion-reduce:animate-none"
      )}
    >
      {message.text}
    </div>
  )
}

const TypingBubble = () => (
  <div className="flex origin-bottom-left animate-pop gap-1 self-start rounded-2xl rounded-bl-sm border bg-card px-3.5 py-3 motion-reduce:animate-none">
    {[0, 150, 300].map((delay) => (
      <span
        key={delay}
        className="size-1.5 animate-typing-dot rounded-full bg-muted-foreground"
        style={{ animationDelay: `${delay}ms` }}
      />
    ))}
  </div>
)

const MapNode = ({ node }: { node: NodeFrame }) => (
  <div
    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
    style={{ left: node.x, top: node.y }}
  >
    <span
      className={cn(
        "size-2.5 rounded-full bg-muted-foreground/30 transition-all duration-200",
        node.scanning && "scale-125 bg-amber-300 ring-4 ring-amber-300/25",
        node.matched && "scale-125 bg-amber-500 ring-4 ring-amber-500/20"
      )}
    />
    <span
      className={cn(
        "text-[11px] whitespace-nowrap text-muted-foreground transition-colors",
        node.matched && "text-foreground"
      )}
    >
      {node.label}
    </span>
  </div>
)

const MemoryMap = ({ nodes }: { nodes: NodeFrame[] }) => (
  <div
    className="relative mx-auto"
    style={{ width: MAP_WIDTH, height: MAP_HEIGHT }}
  >
    {nodes.map((node) => (
      <span
        key={`ray-${node.label}`}
        className="absolute h-[1.5px] origin-left bg-linear-to-r from-amber-500/90 to-amber-500/20 transition-[width,opacity] duration-500 ease-out"
        style={{
          left: MAP_WIDTH / 2,
          top: MAP_HEIGHT / 2,
          width: node.rayLength,
          opacity: node.rayLength ? 1 : 0,
          transform: `rotate(${node.rayAngle}deg)`,
        }}
      />
    ))}
    {nodes.map((node) => (
      <MapNode key={node.label} node={node} />
    ))}
    <Avatar className="absolute top-1/2 left-1/2 size-[26px] -translate-x-1/2 -translate-y-1/2 text-[15px]" />
  </div>
)

/**
 * An animated, scripted example of JournalBuddy at work: a chat thread on the
 * left, and on the right a map of past entries that the "search" sweeps and
 * then locks onto. Screen readers get one description instead of the motion.
 */
export const MemoryDemo = () => {
  const reducedMotion = usePrefersReducedMotion()
  const [state, setState] = useState(START)

  useEffect(() => {
    if (reducedMotion) return
    const timer = setInterval(() => setState(advance), TICK_MS)
    return () => clearInterval(timer)
  }, [reducedMotion])

  const frame = frameAt(reducedMotion ? STILL : state)

  return (
    <div
      role="img"
      aria-label="Example conversation: JournalBuddy answers questions by finding the matching moments in past journal entries."
      className="flex flex-wrap gap-4"
    >
      <div
        aria-hidden="true"
        className="flex h-[400px] min-w-0 flex-[1_1_340px] flex-col overflow-hidden rounded-2xl border bg-card shadow-lg shadow-black/5"
      >
        <div className="flex items-center gap-2.5 border-b px-4 py-3">
          <Avatar className="size-8 text-xl" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold">JournalBuddy</span>
            <span className="text-xs text-muted-foreground">
              {frame.status}
            </span>
          </div>
        </div>
        <div
          className={cn(
            "flex flex-1 flex-col justify-end gap-2 overflow-hidden bg-muted/40 px-4 py-3.5",
            frame.clearing && "animate-fade-out-up motion-reduce:animate-none"
          )}
        >
          {frame.history.map((message, i) => (
            <Bubble
              key={`${message.role}-${message.text}-${i}`}
              message={message}
            />
          ))}
          {frame.question && (
            <Bubble message={{ role: "user", text: frame.question }} animate />
          )}
          {frame.typing && <TypingBubble />}
          {frame.answer && (
            <Bubble
              message={{ role: "assistant", text: frame.answer }}
              animate
            />
          )}
          {frame.receipt && (
            <span className="max-w-[82%] animate-in self-start text-[11px] leading-snug text-amber-700 duration-500 fade-in dark:text-amber-400">
              {frame.receipt}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 border-t px-3 py-2.5">
          <span className="flex h-10 flex-1 items-center rounded-full bg-muted px-4 text-sm text-muted-foreground">
            Message JournalBuddy
          </span>
          <span className="grid size-10 place-items-center rounded-full bg-foreground text-background">
            <ArrowUp className="size-4" />
          </span>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="flex h-[400px] max-w-full flex-[0_0_260px] flex-col overflow-hidden rounded-2xl border bg-amber-50/50 dark:bg-amber-950/10"
      >
        <div className="flex justify-between px-4 py-3 text-xs font-medium text-muted-foreground">
          <span>Memory</span>
          <span className="font-mono text-amber-700 dark:text-amber-400">
            {frame.mapStatus}
          </span>
        </div>
        <MemoryMap nodes={frame.nodes} />
      </div>
    </div>
  )
}
