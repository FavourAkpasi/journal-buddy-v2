"use client"

import Link from "next/link"
import { format } from "date-fns"
import { Book, MessageSquare, PlusCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { EntrySummary } from "@/types/database"

type NewChatDialogProps = { entries: EntrySummary[] }

// Both options are links to /chat: the chat page gives a new chat its id.
export const NewChatDialog = ({ entries }: NewChatDialogProps) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button>
        <PlusCircle className="mr-2 h-4 w-4" />
        Start New Chat
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Start a New Chat</DialogTitle>
        <DialogDescription>
          Choose how you&apos;d like to start your conversation with
          JournalBuddy
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        <Link
          href="/chat"
          className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="transition-colors hover:bg-accent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                General Chat
              </CardTitle>
              <CardDescription>
                Start a new conversation about anything on your mind
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Book className="h-5 w-5" />
              Chat About an Entry
            </CardTitle>
            <CardDescription>
              Select an entry to discuss with JournalBuddy
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] pr-4">
              {entries.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No entries yet. Create your first entry to chat about it!
                </p>
              )}
              {entries.length > 0 && (
                <ul className="space-y-2">
                  {entries.map((entry) => (
                    <li key={entry.id}>
                      <Link
                        href={`/chat?entryId=${entry.id}`}
                        className="block rounded-lg border p-3 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="block text-sm font-medium">
                          {entry.title}
                        </span>
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {format(new Date(entry.created_at), "MMM d, yyyy")}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </DialogContent>
  </Dialog>
)
