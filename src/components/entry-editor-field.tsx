"use client"

import { Controller, type Control } from "react-hook-form"

import { Editor } from "@/components/editor"
import type { EntryFormValues } from "@/lib/entry-form"

type EntryEditorFieldProps = { control: Control<EntryFormValues> }

/** The Tiptap editor wired into an entry form as its `content` field. */
export const EntryEditorField = ({ control }: EntryEditorFieldProps) => (
  <Controller
    name="content"
    control={control}
    render={({ field, fieldState }) => (
      <div className="min-h-[400px] space-y-2">
        <Editor
          content={field.value ?? ""}
          onChange={(html) => field.onChange(html)}
        />
        {fieldState.error && fieldState.isTouched && (
          <p className="text-sm text-destructive">{fieldState.error.message}</p>
        )}
      </div>
    )}
  />
)
