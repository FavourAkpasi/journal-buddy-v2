"use client"

import { useState } from "react"
import { unstable_rethrow } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { LoadingButton } from "@/components/loading-button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

import { login, signInWithGoogle, signup } from "./actions"
import { CheckEmail } from "./check-email"

const authSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
  fullName: z.string().optional(),
})

type AuthFormValues = z.infer<typeof authSchema>

type AuthTab = "login" | "signup"

type PendingAction = "login" | "signup" | "google"

const TRIGGER_CLASSES =
  "relative z-10 h-10 border-0 text-muted-foreground transition-colors duration-300 data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none dark:text-muted-foreground dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-primary-foreground"

const PANEL_CLASSES =
  "flex origin-left animate-flip-in flex-col gap-4 motion-reduce:animate-none"

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-sm text-destructive">{message}</p> : null

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"
    />
    <path
      fill="#34A853"
      d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.1a11 11 0 0 0 0 10z"
    />
    <path
      fill="#EA4335"
      d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z"
    />
  </svg>
)

/**
 * Log in / sign up, with Google as a shared option. A successful sign-up
 * swaps the card for the check-your-email screen.
 */
export const AuthCard = () => {
  const [tab, setTab] = useState<AuthTab>("login")
  // The address a confirmation email was just sent to; while set, the card
  // shows the "check your email" screen instead of the forms.
  const [sentTo, setSentTo] = useState<string | null>(null)
  // Which request is in flight. Every auth button is disabled while any one is,
  // and only the clicked one shows a spinner.
  const [pending, setPending] = useState<PendingAction | null>(null)

  const run = async (action: PendingAction, request: () => Promise<void>) => {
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
      toast.error("Something went wrong. Please try again.")
    } finally {
      if (!redirecting) setPending(null)
    }
  }

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { email: "", password: "", fullName: "" },
  })
  const { errors } = form.formState

  const onLogin = (data: AuthFormValues) =>
    run("login", async () => {
      const formData = new FormData()
      formData.append("email", data.email)
      formData.append("password", data.password)

      const result = await login(formData)
      if (result?.error) {
        toast.error(result.error)
      }
    })

  const onSignup = (data: AuthFormValues) =>
    run("signup", async () => {
      const formData = new FormData()
      formData.append("email", data.email)
      formData.append("password", data.password)
      if (data.fullName) {
        formData.append("fullName", data.fullName)
      }

      const result = await signup(formData)
      if (result?.error) {
        toast.error(result.error)
      } else if (result?.success) {
        form.resetField("password")
        setSentTo(data.email)
      }
    })

  // On success the action redirects to Google, so this only returns on error.
  const onGoogleLogin = () =>
    run("google", async () => {
      const result = await signInWithGoogle()
      if (result?.error) {
        toast.error(result.error)
      }
    })

  const showForm = (next: AuthTab) => {
    setSentTo(null)
    setTab(next)
  }

  if (sentTo) {
    return (
      <CheckEmail
        email={sentTo}
        onUseDifferentEmail={() => showForm("signup")}
        onBackToLogin={() => showForm("login")}
      />
    )
  }

  return (
    <Card className="gap-5 p-7 shadow-2xl shadow-black/10">
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as AuthTab)}
        className="gap-5"
      >
        <TabsList className="relative grid h-auto w-full grid-cols-2 p-1">
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-primary shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none",
              tab === "signup" && "translate-x-full"
            )}
          />
          <TabsTrigger value="login" className={TRIGGER_CLASSES}>
            Log in
          </TabsTrigger>
          <TabsTrigger value="signup" className={TRIGGER_CLASSES}>
            Sign up
          </TabsTrigger>
        </TabsList>

        <TabsContent value="login">
          <form
            onSubmit={form.handleSubmit(onLogin)}
            noValidate
            className={PANEL_CLASSES}
          >
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Welcome back</h2>
              <p className="text-sm text-muted-foreground">
                Log in to pick up where you left off.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="h-11"
                {...form.register("email")}
              />
              <FieldError message={errors.email?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                className="h-11"
                {...form.register("password")}
              />
              <FieldError message={errors.password?.message} />
            </div>
            <LoadingButton
              type="submit"
              className="h-11 w-full"
              loading={pending === "login"}
              disabled={pending !== null}
            >
              Log in
            </LoadingButton>
          </form>
        </TabsContent>

        <TabsContent value="signup">
          <form
            onSubmit={form.handleSubmit(onSignup)}
            noValidate
            className={PANEL_CLASSES}
          >
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Start your journal</h2>
              <p className="text-sm text-muted-foreground">
                Free to use. Only you can read your entries.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-name">Full name</Label>
              <Input
                id="signup-name"
                placeholder="Ada Lovelace"
                className="h-11"
                {...form.register("fullName")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">Email</Label>
              <Input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                className="h-11"
                {...form.register("email")}
              />
              <FieldError message={errors.email?.message} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">Password</Label>
              <Input
                id="signup-password"
                type="password"
                placeholder="At least 6 characters"
                className="h-11"
                {...form.register("password")}
              />
              <FieldError message={errors.password?.message} />
            </div>
            <LoadingButton
              type="submit"
              className="h-11 w-full"
              loading={pending === "signup"}
              disabled={pending !== null}
            >
              Create account
            </LoadingButton>
          </form>
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <LoadingButton
        variant="outline"
        type="button"
        className="h-11 w-full"
        onClick={onGoogleLogin}
        loading={pending === "google"}
        disabled={pending !== null}
        icon={<GoogleIcon />}
      >
        Continue with Google
      </LoadingButton>
    </Card>
  )
}
