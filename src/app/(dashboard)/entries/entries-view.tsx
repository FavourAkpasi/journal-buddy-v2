"use client"

import Link from "next/link"
import { format } from "date-fns"
import { MessageSquare } from "lucide-react"

import { ViewToggle } from "@/components/view-toggle"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useViewMode } from "@/hooks/use-view-mode"
import { cn } from "@/lib/utils"
import type { EntryListItem } from "@/types/database"

import { DeleteEntryButton } from "./delete-button"

type EntriesClientProps = { entries: EntryListItem[] }

type EntryCardProps = { entry: EntryListItem; layout: "list" | "grid" }

/**
 * The whole card opens the entry, through the title link stretched over it
 * (`after:inset-0`). The footer actions sit above that overlay, so no link or
 * button is nested inside another.
 */
const EntryCard = ({ entry, layout }: EntryCardProps) => {
  const isGrid = layout === "grid"
  const date = format(new Date(entry.created_at), "MMM d, yyyy")

  return (
    <Card
      className={cn(
        "relative transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-accent/50",
        isGrid && "flex h-full flex-col"
      )}
    >
      <CardHeader
        className={cn(
          !isGrid && "flex flex-row items-center justify-between space-y-0 pb-2"
        )}
      >
        <CardTitle
          className={cn(isGrid ? "line-clamp-1" : "text-xl font-semibold")}
        >
          <Link
            href={`/entries/${entry.id}`}
            className="outline-none after:absolute after:inset-0"
          >
            {entry.title}
          </Link>
        </CardTitle>
        <span
          className={cn(
            "text-muted-foreground",
            isGrid ? "text-xs" : "text-sm"
          )}
        >
          {date}
        </span>
      </CardHeader>
      <CardContent className={cn(isGrid && "flex-1")}>
        <p
          className={cn(
            "text-sm whitespace-pre-line text-muted-foreground",
            isGrid ? "line-clamp-3" : "line-clamp-2"
          )}
        >
          {entry.excerpt}
        </p>
      </CardContent>
      <CardFooter
        className={cn(
          "relative z-10 ml-auto w-fit justify-end gap-2",
          isGrid ? "mt-auto pt-4" : "pt-0"
        )}
      >
        <Button
          asChild
          variant="ghost"
          size={isGrid ? "icon" : "sm"}
          title={isGrid ? "Chat about this entry" : undefined}
        >
          <Link href={`/chat?entryId=${entry.id}`}>
            <MessageSquare className={cn("h-4 w-4", !isGrid && "mr-2")} />
            {isGrid ? (
              <span className="sr-only">Chat about this entry</span>
            ) : (
              "Chat"
            )}
          </Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/entries/${entry.id}/edit`}>Edit</Link>
        </Button>
        <DeleteEntryButton id={entry.id} title={entry.title} />
      </CardFooter>
    </Card>
  )
}

export const EntriesClient = ({ entries }: EntriesClientProps) => {
  // Persisted in localStorage; server render uses the default.
  const [view, handleViewChange] = useViewMode("entries-view")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Entries</h1>
        <div className="flex items-center gap-3">
          <ViewToggle view={view} onViewChange={handleViewChange} />
          <Button asChild>
            <Link href="/">New Entry</Link>
          </Button>
        </div>
      </div>

      {entries.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No entries yet. Start writing!
        </div>
      )}

      {entries.length > 0 && (
        <div
          className={cn(
            view === "list"
              ? "space-y-3"
              : "grid gap-4 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} layout={view} />
          ))}
        </div>
      )}
    </div>
  )
}
