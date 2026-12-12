"use client"

import { useEffect, useState } from "react"

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { cn } from "@/lib/utils"

export const WORDS = [
  "remembers",
  "listens",
  "reflects",
  "suggests",
  "answers",
] as const

export const WORD_MS = 2800

const placement = (index: number, current: number) => {
  if (index === current) return "translate-y-0 opacity-100 blur-0"
  const previous = (current - 1 + WORDS.length) % WORDS.length
  if (index === previous) return "-translate-y-[0.45em] opacity-0 blur-sm"
  return "translate-y-[0.45em] opacity-0 blur-sm"
}

/**
 * The headline's verb, cycling through what JournalBuddy does. All words share
 * one grid cell, so the line keeps the widest word's width and never jumps;
 * the leaving word lifts away as the next rises in. Screen readers (and
 * reduced motion) get the first word only.
 */
export const RotatingWord = () => {
  const reducedMotion = usePrefersReducedMotion()
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = setInterval(
      () => setCurrent((index) => (index + 1) % WORDS.length),
      WORD_MS
    )
    return () => clearInterval(timer)
  }, [reducedMotion])

  const shown = reducedMotion ? 0 : current

  return (
    <>
      <span className="sr-only">{WORDS[0]}.</span>
      <span aria-hidden="true" className="inline-grid">
        {WORDS.map((word, index) => (
          <em
            key={word}
            data-active={index === shown || undefined}
            className={cn(
              "col-start-1 row-start-1 pr-[0.08em] text-amber-700 transition-[translate,opacity,filter] duration-700 ease-[cubic-bezier(0.3,0.7,0.4,1)] dark:text-amber-400",
              placement(index, shown)
            )}
          >
            {word}.
          </em>
        ))}
      </span>
    </>
  )
}
