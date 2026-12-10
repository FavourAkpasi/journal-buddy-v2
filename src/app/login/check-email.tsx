"use client"

import { useState } from "react"
import { unstable_rethrow } from "next/navigation"
import { MailCheck, RotateCw } from "lucide-react"
import { toast } from "sonner"

import { LoadingButton } from "@/components/loading-button"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { resendConfirmation } from "./actions"

type CheckEmailProps = {
  email: string
  onUseDifferentEmail: () => void
  onBackToLogin: () => void
}

export const CheckEmail = ({
  email,
  onUseDifferentEmail,
  onBackToLogin,
}: CheckEmailProps) => {
  const [resending, setResending] = useState(false)

  const resend = async () => {
    setResending(true)
    try {
      const result = await resendConfirmation(email)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success(`Sent another confirmation email to ${email}`)
      }
    } catch (error) {
      unstable_rethrow(error)
      toast.error("Something went wrong. Please try again.")
    } finally {
      setResending(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="items-center text-center">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="size-6" aria-hidden="true" />
        </div>
        <CardTitle>
          <h1 className="text-xl">Check your email</h1>
        </CardTitle>
        <CardDescription>
          We sent a confirmation link to{" "}
          <strong className="font-medium break-all text-foreground">
            {email}
          </strong>
          . Click it to finish creating your account.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 text-center text-sm text-muted-foreground">
        <p>Can&apos;t find it? Check your spam or promotions folder.</p>
        <p>Already have an account with this email? Just log in.</p>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        <LoadingButton
          variant="outline"
          className="w-full"
          onClick={resend}
          loading={resending}
          icon={<RotateCw aria-hidden="true" />}
        >
          Resend email
        </LoadingButton>
        <div className="flex w-full justify-between">
          <Button variant="link" className="px-0" onClick={onUseDifferentEmail}>
            Use a different email
          </Button>
          <Button variant="link" className="px-0" onClick={onBackToLogin}>
            Back to login
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
