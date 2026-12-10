import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Sign-in link problem · JournalBuddy",
}

const AuthCodeErrorPage = () => (
  <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>
          <h1>We couldn&apos;t sign you in with that link</h1>
        </CardTitle>
        <CardDescription>
          The link may have expired or already been used.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>
          If you were confirming your email, it may already be confirmed — try
          logging in with your email and password.
        </p>
        <p>
          Opened the link in a different browser or device from the one you
          signed up on? Log in from here instead.
        </p>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link href="/login">Go to login</Link>
        </Button>
      </CardFooter>
    </Card>
  </main>
)

export default AuthCodeErrorPage
