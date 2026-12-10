"use client"

import { ConfirmDeleteButton } from "@/components/confirm-delete-button"

import { deleteChat } from "./actions"

type DeleteChatButtonProps = { id: string; title: string }

export const DeleteChatButton = ({ id, title }: DeleteChatButtonProps) => (
  <ConfirmDeleteButton
    title="Delete Chat"
    label="Delete chat"
    description={
      <>
        Are you sure you want to delete &quot;{title}&quot;? This action cannot
        be undone.
      </>
    }
    successMessage="Chat deleted successfully"
    onDelete={() => deleteChat(id)}
  />
)
