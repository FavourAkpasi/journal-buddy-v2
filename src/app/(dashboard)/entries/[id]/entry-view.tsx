import Link from "next/link"
import { format } from "date-fns"
import { ArrowLeft, Edit, MessageSquare } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { sanitizeEntryHtml } from "@/lib/sanitize-entry-html"
import type { Entry } from "@/types/database"

import { DeleteEntryButton } from "../delete-button"

type EntryViewProps = {
  entry: Pick<Entry, "id" | "title" | "content" | "created_at">
}

// A Server Component, so the sanitizer runs on the server and never ships to
// the browser.
export const EntryView = ({ entry }: EntryViewProps) => (
  <div className="mx-auto max-w-4xl space-y-6">
    <div className="flex items-center gap-4">
      <Button asChild variant="ghost" size="sm">
        <Link href="/entries">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Entries
        </Link>
      </Button>
    </div>

    <div className="flex items-center justify-end gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/chat?entryId=${entry.id}`}>
          <MessageSquare className="h-4 w-4" />
          <span className="sr-only">Chat about this entry</span>
        </Link>
      </Button>
      <Button asChild variant="ghost" size="sm">
        <Link href={`/entries/${entry.id}/edit`}>
          <Edit className="h-4 w-4" />
          <span className="sr-only">Edit entry</span>
        </Link>
      </Button>
      <DeleteEntryButton
        id={entry.id}
        title={entry.title}
        redirectTo="/entries"
      />
    </div>

    <Card>
      <CardHeader>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{entry.title}</h1>
          <p className="text-sm text-muted-foreground">
            Created on {format(new Date(entry.created_at), "PPP")}
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="prose prose-sm dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: sanitizeEntryHtml(entry.content) }}
        />
      </CardContent>
    </Card>
  </div>
)
