"use client"

import type { ComponentProps, ReactNode } from "react"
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
