"use client"

import { useState, type MouseEvent, type ReactNode } from "react"
import { Loader2, Trash2 } from "lucide-react"
import { unstable_rethrow } from "next/navigation"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"

type DeleteResult = { error?: string }

type ConfirmDeleteButtonProps = {
  /** Dialog title, e.g. "Delete Entry". */
  title: string
  description: ReactNode
  /** Accessible name for the trash icon button. */
  label: string
  successMessage: string
  onDelete: () => Promise<DeleteResult>
  /** Runs after a successful delete (e.g. navigate away). */
  onDeleted?: () => void
}

/**
 * Trash button + confirmation dialog. While the delete request is in flight the
 * dialog stays open, Delete shows a spinner, and both dialog buttons are
 * disabled so the request can't be sent twice.
 */
export const ConfirmDeleteButton = ({
  title,
  description,
  label,
  successMessage,
  onDelete,
  onDeleted,
}: ConfirmDeleteButtonProps) => {
  const [open, setOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async (event: MouseEvent) => {
    // Keep the dialog open until the request finishes.
    event.preventDefault()
    setIsDeleting(true)
    try {
      const result = await onDelete()
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(successMessage)
      setOpen(false)
      onDeleted?.()
    } catch (error) {
      unstable_rethrow(error)
      toast.error("Something went wrong. Please try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      // Ignore Escape / outside clicks while deleting.
      onOpenChange={(next) => !isDeleting && setOpen(next)}
    >
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={label}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            aria-busy={isDeleting || undefined}
            className={buttonVariants({ variant: "destructive" })}
          >
            {isDeleting && (
              <Loader2 className="animate-spin" aria-hidden="true" />
            )}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
