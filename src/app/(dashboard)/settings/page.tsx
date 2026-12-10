'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Moon, Sun, Monitor } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { toast } from 'sonner'
import { useMounted } from '@/hooks/use-mounted'

export default function SettingsPage() {
    const { setTheme, theme } = useTheme()
    // The resolved theme only exists on the client.
    const mounted = useMounted()
    const [aiName, setAiName] = useState('JournalBuddy')

    function onSavePreferences() {
        toast.success('Preferences saved')
        // In a real app, we'd save 'aiName' to the database here
    }

    if (!mounted) return null

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Settings</h1>
            </div>

            <Tabs defaultValue="appearance" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="appearance">Appearance</TabsTrigger>
                    <TabsTrigger value="ai">AI Preferences</TabsTrigger>
                    <TabsTrigger value="account">Account</TabsTrigger>
                </TabsList>

                <TabsContent value="appearance" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Theme</CardTitle>
                            <CardDescription>
                                Customize the look and feel of the application.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-6">
                            <div className="flex items-center justify-between space-x-2">
                                <Label htmlFor="theme-mode" className="flex flex-col space-y-1">
                                    <span>Interface Theme</span>
                                    <span className="font-normal leading-snug text-muted-foreground">
                                        Select your preferred theme for the dashboard.
                                    </span>
                                </Label>
                                <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
                                    <Button
                                        variant={theme === 'light' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('light')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Sun className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant={theme === 'dark' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('dark')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Moon className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        variant={theme === 'system' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('system')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Monitor className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="ai" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>AI Companion</CardTitle>
                            <CardDescription>
                                Customize how JournalBuddy interacts with you.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="ai-name">AI Name</Label>
                                <Input
                                    id="ai-name"
                                    value={aiName}
                                    onChange={(e) => setAiName(e.target.value)}
                                    placeholder="JournalBuddy"
                                />
                                <p className="text-sm text-muted-foreground">
                                    What would you like to call your AI companion?
                                </p>
                            </div>

                            <div className="flex items-center justify-between space-x-2">
                                <Label htmlFor="proactive-mode" className="flex flex-col space-y-1">
                                    <span>Proactive Mode</span>
                                    <span className="font-normal leading-snug text-muted-foreground">
                                        Allow the AI to suggest topics based on your recent activity.
                                    </span>
                                </Label>
                                <Switch id="proactive-mode" defaultChecked />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button onClick={onSavePreferences}>Save Changes</Button>
                        </CardFooter>
                    </Card>
                </TabsContent>

                <TabsContent value="account" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Account Information</CardTitle>
                            <CardDescription>Manage your account details.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                To update your profile details, please visit the <a href="/profile" className="underline">Profile</a> page.
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
