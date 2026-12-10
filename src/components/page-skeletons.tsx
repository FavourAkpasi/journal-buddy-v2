import type { ReactNode } from "react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// Building blocks for the dashboard's `loading.tsx` files: a minimal outline
// of each page that renders instantly on navigation while its data loads.

type PageSkeletonProps = { label: string; children: ReactNode }

/** Wraps a skeleton so screen readers hear "Loading <label>…" once. */
export const PageSkeleton = ({ label, children }: PageSkeletonProps) => (
  <div role="status" aria-busy="true" className="space-y-6">
    <span className="sr-only">Loading {label}…</span>
    {children}
  </div>
)

type HeaderSkeletonProps = { actions?: number }

/** The page title row, with optional button-sized placeholders on the right. */
export const HeaderSkeleton = ({ actions = 0 }: HeaderSkeletonProps) => (
  <div className="flex items-center justify-between" aria-hidden="true">
    <Skeleton className="h-9 w-48" />
    <div className="flex items-center gap-3">
      {Array.from({ length: actions }, (_, i) => (
        <Skeleton key={i} className="h-9 w-24" />
      ))}
    </div>
  </div>
)

type TextLinesSkeletonProps = { lines: number; className?: string }

/** A paragraph of text lines, the last one shorter. */
export const TextLinesSkeleton = ({
  lines,
  className,
}: TextLinesSkeletonProps) => (
  <div className={cn("space-y-2", className)} aria-hidden="true">
    {Array.from({ length: lines }, (_, i) => (
      <Skeleton
        key={i}
        className={cn("h-4", i === lines - 1 ? "w-2/3" : "w-full")}
      />
    ))}
  </div>
)

type CardGridSkeletonProps = { cards?: number; lines?: number }

/** The entries/discussions card grid. */
export const CardGridSkeleton = ({
  cards = 6,
  lines = 3,
}: CardGridSkeletonProps) => (
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
    {Array.from({ length: cards }, (_, i) => (
      <Card key={i}>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-24" />
        </CardHeader>
        <CardContent>
          <TextLinesSkeleton lines={lines} />
        </CardContent>
      </Card>
    ))}
  </div>
)
