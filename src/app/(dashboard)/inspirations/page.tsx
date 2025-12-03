'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Sparkles, PenLine, Loader2 } from 'lucide-react'
import { generateInspirations } from './actions'
import { toast } from 'sonner'
import Link from 'next/link'

interface Prompt {
    title: string
    description: string
}

export default function InspirationsPage() {
    const [prompts, setPrompts] = useState<Prompt[]>([])
    const [isLoading, setIsLoading] = useState(false)

    async function onGenerate() {
        setIsLoading(true)
        const result = await generateInspirations()
        setIsLoading(false)

        if (result.error) {
            toast.error(result.error)
        } else if (result.prompts) {
            setPrompts(result.prompts)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Inspirations</h1>
            </div>

            <div className="flex flex-col items-center justify-center space-y-4 py-8">
                <div className="text-center space-y-2 max-w-md">
                    <h2 className="text-xl font-semibold">Need something to write about?</h2>
                    <p className="text-muted-foreground">
                        Let JournalBuddy analyze your profile and past entries to suggest personalized writing prompts.
                    </p>
                </div>

                <Button size="lg" onClick={onGenerate} disabled={isLoading} className="gap-2">
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Generate Prompts
                </Button>
            </div>

            {prompts.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {prompts.map((prompt, index) => (
                        <Card key={index} className="flex flex-col">
                            <CardHeader>
                                <CardTitle>{prompt.title}</CardTitle>
                                <CardDescription>{prompt.description}</CardDescription>
                            </CardHeader>
                            <CardFooter className="mt-auto pt-4">
                                <Link href={`/?title=${encodeURIComponent(prompt.title)}&content=${encodeURIComponent(prompt.description)}`} className="w-full">
                                    <Button variant="outline" className="w-full gap-2">
                                        <PenLine className="h-4 w-4" />
                                        Write about this
                                    </Button>
                                </Link>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
