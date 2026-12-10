"use client"

import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { EntryEditorField } from "@/components/entry-editor-field"
import { LoadingButton } from "@/components/loading-button"
import { Input } from "@/components/ui/input"
import {
  MAX_TITLE_LENGTH,
  entryFormData,
  entrySchema,
  type EntryFormValues,
} from "@/lib/entry-form"

import { createEntry } from "./actions"

export const NewEntryForm = () => {
  const router = useRouter()
  const {
    control,
    formState: { errors, isSubmitting, isValid },
    handleSubmit,
    register,
  } = useForm<EntryFormValues>({
    resolver: zodResolver(entrySchema),
    // Validate as the user types so Save enables once there's a title and body.
    mode: "onChange",
    defaultValues: { title: "", content: "" },
  })

  const onSubmit = async (values: EntryFormValues) => {
    const result = await createEntry(entryFormData(values))

    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success(result.success)
    if (result.entryId) {
      router.push(`/entries/${result.entryId}`)
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="mx-auto max-w-3xl space-y-4"
    >
      <div className="space-y-2">
        <Input
          placeholder="Entry Title (e.g., A Day at the Park)"
          aria-label="Entry title"
          className="text-lg font-semibold"
          maxLength={MAX_TITLE_LENGTH}
          aria-invalid={errors.title ? true : undefined}
          {...register("title")}
        />
        {errors.title && (
          <p className="text-sm text-destructive">{errors.title.message}</p>
        )}
      </div>

      <EntryEditorField control={control} />

      <div className="flex justify-end">
        <LoadingButton
          type="submit"
          size="lg"
          loading={isSubmitting}
          disabled={!isValid}
        >
          Save Entry
        </LoadingButton>
      </div>
    </form>
  )
}
