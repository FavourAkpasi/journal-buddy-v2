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
import type { Entry } from "@/types/database"

import { updateEntry } from "../../edit-actions"

type EditEntryFormProps = { entry: Pick<Entry, "id" | "title" | "content"> }

export const EditEntryForm = ({ entry }: EditEntryFormProps) => {
  const router = useRouter()
  const {
    control,
    formState: { errors, isDirty, isSubmitting, isValid },
    handleSubmit,
    register,
  } = useForm<EntryFormValues>({
    resolver: zodResolver(entrySchema),
    mode: "onChange",
    // isDirty compares against these: Update enables only after a real change.
    defaultValues: { title: entry.title, content: entry.content },
  })

  const onSubmit = async (values: EntryFormValues) => {
    const formData = entryFormData(values)
    formData.append("id", entry.id)
    const result = await updateEntry(formData)

    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success(result.success)
    router.push("/entries")
    router.refresh()
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="mx-auto max-w-3xl space-y-4"
    >
      <div className="space-y-2">
        <Input
          placeholder="Entry Title"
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
          disabled={!isDirty || !isValid}
        >
          Update Entry
        </LoadingButton>
      </div>
    </form>
  )
}
