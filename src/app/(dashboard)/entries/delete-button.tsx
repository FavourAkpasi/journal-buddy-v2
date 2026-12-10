"use client"

import { useRouter } from "next/navigation"

import { ConfirmDeleteButton } from "@/components/confirm-delete-button"

import { deleteEntry } from "./actions"

type DeleteEntryButtonProps = {
  id: string
  title?: string
  /** Where to go after deleting — set it on the entry's own page. */
  redirectTo?: string
}

export const DeleteEntryButton = ({
  id,
  title,
  redirectTo,
}: DeleteEntryButtonProps) => {
  const router = useRouter()

  return (
    <ConfirmDeleteButton
      title="Delete Entry"
      label="Delete entry"
      description={
        <>
          Are you sure you want to delete {title ? `"${title}"` : "this entry"}?
          This action cannot be undone.
        </>
      }
      successMessage="Entry deleted successfully"
      onDelete={() => deleteEntry(id)}
      onDeleted={redirectTo ? () => router.push(redirectTo) : undefined}
    />
  )
}
