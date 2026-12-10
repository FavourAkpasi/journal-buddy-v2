'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { unstable_rethrow } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { login, signup, signInWithGoogle } from './actions'
import { LoadingButton } from '@/components/loading-button'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'

const authSchema = z.object({
    email: z.string().email({ message: 'Invalid email address' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
    fullName: z.string().optional(),
})

type AuthFormValues = z.infer<typeof authSchema>

export default function LoginPage() {
    // Which request is in flight. Every auth button is disabled while any one is,
    // and only the clicked one shows a spinner.
    const [pending, setPending] = useState<'login' | 'signup' | 'google' | null>(null)

    const run = async (action: 'login' | 'signup' | 'google', request: () => Promise<void>) => {
        setPending(action)
        let redirecting = false
        try {
            await request()
        } catch (error) {
            // A successful login/OAuth start redirects: Next rejects the action
            // with a redirect error that it must handle itself. Re-throw it and
            // keep the spinner while the page navigates away.
            redirecting = true
            unstable_rethrow(error)
            redirecting = false
            toast.error('Something went wrong. Please try again.')
        } finally {
            if (!redirecting) setPending(null)
        }
    }

    const form = useForm<AuthFormValues>({
        resolver: zodResolver(authSchema),
        defaultValues: {
            email: '',
            password: '',
            fullName: '',
        },
    })

    const onLogin = (data: AuthFormValues) =>
        run('login', async () => {
            const formData = new FormData()
            formData.append('email', data.email)
            formData.append('password', data.password)

            const result = await login(formData)
            if (result?.error) {
                toast.error(result.error)
            }
        })

    const onSignup = (data: AuthFormValues) =>
        run('signup', async () => {
            const formData = new FormData()
            formData.append('email', data.email)
            formData.append('password', data.password)
            if (data.fullName) {
                formData.append('fullName', data.fullName)
            }

            const result = await signup(formData)
            if (result?.error) {
                toast.error(result.error)
            } else if (result?.success) {
                toast.success(result.success)
            }
        })

    // On success the action redirects to Google, so this only returns on error.
    const onGoogleLogin = () =>
        run('google', async () => {
            const result = await signInWithGoogle()
            if (result?.error) {
                toast.error(result.error)
            }
        })

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
            <Tabs defaultValue="login" className="w-full max-w-md">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                    <Card>
                        <CardHeader>
                            <CardTitle>Login</CardTitle>
                            <CardDescription>
                                Enter your email below to login to your account
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="m@example.com"
                                    {...form.register('email')}
                                />
                                {form.formState.errors.email && (
                                    <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    {...form.register('password')}
                                />
                                {form.formState.errors.password && (
                                    <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>
                                )}
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col space-y-2">
                            <LoadingButton
                                className="w-full"
                                onClick={form.handleSubmit(onLogin)}
                                loading={pending === 'login'}
                                disabled={pending !== null}
                            >
                                Login
                            </LoadingButton>
                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-background px-2 text-muted-foreground">
                                        Or continue with
                                    </span>
                                </div>
                            </div>
                            <LoadingButton
                                variant="outline"
                                className="w-full"
                                onClick={onGoogleLogin}
                                loading={pending === 'google'}
                                disabled={pending !== null}
                                icon={
                                    <svg className="h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path></svg>
                                }
                            >
                                Google
                            </LoadingButton>
                        </CardFooter>
                    </Card>
                </TabsContent>

                <TabsContent value="signup">
                    <Card>
                        <CardHeader>
                            <CardTitle>Sign Up</CardTitle>
                            <CardDescription>
                                Create a new account to start journaling
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="signup-name">Full Name</Label>
                                <Input
                                    id="signup-name"
                                    placeholder="John Doe"
                                    {...form.register('fullName')}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="signup-email">Email</Label>
                                <Input
                                    id="signup-email"
                                    type="email"
                                    placeholder="m@example.com"
                                    {...form.register('email')}
                                />
                                {form.formState.errors.email && (
                                    <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="signup-password">Password</Label>
                                <Input
                                    id="signup-password"
                                    type="password"
                                    {...form.register('password')}
                                />
                                {form.formState.errors.password && (
                                    <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>
                                )}
                            </div>
                        </CardContent>
                        <CardFooter className="flex flex-col space-y-2">
                            <LoadingButton
                                className="w-full"
                                onClick={form.handleSubmit(onSignup)}
                                loading={pending === 'signup'}
                                disabled={pending !== null}
                            >
                                Sign Up
                            </LoadingButton>
                        </CardFooter>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
