import { createClient } from '@/lib/supabase/server'
import { format } from 'date-fns'
import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Trash2, MessageSquare } from 'lucide-react'
import { deleteEntry } from './actions'
import { DeleteEntryButton } from './delete-button'

export default async function EntriesPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: entries } = await supabase
        .from('entries')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">My Entries</h1>
                <Link href="/">
                    <Button>New Entry</Button>
                </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {entries?.map((entry) => (
                    <Card key={entry.id} className="flex flex-col">
                        <CardHeader>
                            <CardTitle className="line-clamp-1">{entry.title}</CardTitle>
                            <div className="text-xs text-muted-foreground">
                                {format(new Date(entry.created_at), 'PPP')}
                            </div>
                        </CardHeader>
                        <CardContent className="flex-1">
                            <div
                                className="line-clamp-3 text-sm text-muted-foreground prose prose-sm dark:prose-invert"
                                dangerouslySetInnerHTML={{ __html: entry.content }}
                            />
                        </CardContent>
                        <CardFooter className="flex justify-between">
                            <div className="flex gap-2">
                                <Link href={`/chat?entryId=${entry.id}`}>
                                    <Button variant="ghost" size="sm">
                                        <MessageSquare className="mr-2 h-4 w-4" />
                                        Chat
                                    </Button>
                                </Link>
                                <Link href={`/entries/${entry.id}/edit`}>
                                    <Button variant="ghost" size="sm">
                                        Edit
                                    </Button>
                                </Link>
                            </div>
                            <DeleteEntryButton id={entry.id} />
                        </CardFooter>
                    </Card>
                ))}
                {entries?.length === 0 && (
                    <div className="col-span-full text-center text-muted-foreground py-12">
                        No entries yet. Start writing!
                    </div>
                )}
            </div>
        </div>
    )
}
