"use client"

import type { ComponentProps, ReactNode } from "react"
import { useFormStatus } from "react-dom"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"

type LoadingButtonProps = ComponentProps<typeof Button> & {
  /** While true the button is disabled and shows a spinner. */
  loading?: boolean
  /** Leading icon, swapped for the spinner while loading. */
  icon?: ReactNode
}

/**
 * A Button for anything that sends a request: disabled while the request is in
 * flight (so it can't be sent twice) and showing a spinner.
 */
export const LoadingButton = ({
  loading = false,
  icon,
  disabled,
  children,
  ...props
}: LoadingButtonProps) => (
  <Button
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    {...props}
  >
    {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : icon}
    {children}
  </Button>
)

type SubmitButtonProps = Omit<LoadingButtonProps, "loading" | "type">

/**
 * Submit button for `<form action={…}>`. Reads the form's pending state with
 * `useFormStatus` — component state set inside a form action isn't rendered
 * until the action finishes, so a manual `isLoading` flag never shows.
 * Must be rendered inside the `<form>`.
 */
export const SubmitButton = (props: SubmitButtonProps) => {
  const { pending } = useFormStatus()
  return <LoadingButton type="submit" loading={pending} {...props} />
}
