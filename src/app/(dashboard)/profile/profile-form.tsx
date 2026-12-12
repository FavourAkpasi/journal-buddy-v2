"use client"

import { useState, type KeyboardEvent } from "react"
import { unstable_rethrow } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, X } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { LoadingButton } from "@/components/loading-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  MAX_HOBBIES,
  MAX_HOBBY_LENGTH,
  hobbyError,
  normalizeHobby,
} from "@/lib/hobbies"
import type { AuthUser } from "@/lib/supabase/auth"
import type { Profile } from "@/types/database"

import { updateProfile } from "./actions"

const MIN_AGE = 1
const MAX_AGE = 120

const isValidAge = (age: string) => {
  if (age === "") return true
  const value = Number(age)
  return Number.isInteger(value) && value >= MIN_AGE && value <= MAX_AGE
}

const profileSchema = z.object({
  fullName: z.string().max(100, "Keep your name under 100 characters."),
  // The raw input value; "" means not set. The server re-validates.
  age: z
    .string()
    .refine(
      isValidAge,
      `Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}.`
    ),
  hobbies: z.array(z.string()).max(MAX_HOBBIES),
})

type ProfileFormValues = z.infer<typeof profileSchema>

const toFormData = ({ fullName, age, hobbies }: ProfileFormValues) => {
  const formData = new FormData()
  formData.append("fullName", fullName)
  formData.append("age", age)
  hobbies.forEach((hobby) => formData.append("hobbies", hobby))
  return formData
}

type ProfileFormProps = { user: AuthUser; profile: Profile | null }

export const ProfileForm = ({ user, profile }: ProfileFormProps) => {
  const {
    control,
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    // isDirty compares against these, so Save is only enabled after a real
    // change, and disables again if the change is undone.
    defaultValues: {
      fullName: profile?.full_name ?? "",
      age: profile?.preferences?.age ? String(profile.preferences.age) : "",
      hobbies: profile?.preferences?.hobbies ?? [],
    },
  })
  const hobbies = useWatch({ control, name: "hobbies" })
  const setHobbies = (next: string[]) =>
    setValue("hobbies", next, { shouldDirty: true })

  // The hobby being typed; not a form value, so typing alone doesn't enable Save.
  const [draft, setDraft] = useState("")
  const [draftError, setDraftError] = useState<string | null>(null)
  // The hobby waiting for the user to confirm its removal. Kept after the
  // dialog closes so its title doesn't go blank during the close animation.
  const [pendingRemoval, setPendingRemoval] = useState("")
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  const isFull = hobbies.length >= MAX_HOBBIES

  const addHobby = () => {
    const error = hobbyError(hobbies, draft)
    setDraftError(error)
    if (error) return
    setHobbies([...hobbies, normalizeHobby(draft)])
    setDraft("")
  }

  // Enter adds the hobby instead of submitting the whole form.
  const onDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return
    event.preventDefault()
    addHobby()
  }

  const askToRemove = (hobby: string) => {
    setPendingRemoval(hobby)
    setIsConfirmOpen(true)
  }

  const confirmRemoval = () => {
    setHobbies(hobbies.filter((h) => h !== pendingRemoval))
    setIsConfirmOpen(false)
  }

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      const result = await updateProfile(toFormData(values))
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(result.success)
      // The saved values become the new baseline, so Save disables again.
      reset(values)
    } catch (error) {
      unstable_rethrow(error)
      toast.error("Something went wrong. Please try again.")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={user.email} disabled />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fullName">Full Name</Label>
        <Input
          id="fullName"
          placeholder="e.g. John Doe"
          aria-invalid={errors.fullName ? true : undefined}
          {...register("fullName")}
        />
        {errors.fullName && (
          <p className="text-sm text-destructive">{errors.fullName.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="age">Age</Label>
        <Input
          id="age"
          type="number"
          min={MIN_AGE}
          max={MAX_AGE}
          step={1}
          placeholder="e.g. 25"
          aria-invalid={errors.age ? true : undefined}
          {...register("age")}
        />
        {errors.age && (
          <p className="text-sm text-destructive">{errors.age.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="hobby">Hobbies</Label>
          <span className="text-xs text-muted-foreground">
            {hobbies.length}/{MAX_HOBBIES}
          </span>
        </div>
        <div className="flex gap-2">
          <Input
            id="hobby"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              setDraftError(null)
            }}
            onKeyDown={onDraftKeyDown}
            disabled={isFull}
            maxLength={MAX_HOBBY_LENGTH}
            placeholder={
              isFull
                ? `You've added the maximum of ${MAX_HOBBIES} hobbies`
                : "e.g. Hiking"
            }
            aria-invalid={draftError ? true : undefined}
            aria-describedby={draftError ? "hobby-error" : undefined}
          />
          <Button
            type="button"
            variant="outline"
            onClick={addHobby}
            disabled={isFull}
          >
            <Plus aria-hidden="true" />
            Add
          </Button>
        </div>
        {draftError && (
          <p id="hobby-error" className="text-sm text-destructive">
            {draftError}
          </p>
        )}
        {hobbies.length > 0 && (
          <ul aria-label="Your hobbies" className="flex flex-wrap gap-2 pt-1">
            {hobbies.map((hobby) => (
              <li key={hobby}>
                <Badge variant="secondary" className="gap-1 py-1 pr-1 text-sm">
                  {hobby}
                  <button
                    type="button"
                    onClick={() => askToRemove(hobby)}
                    aria-label={`Remove ${hobby}`}
                    className="rounded-sm p-0.5 hover:bg-muted-foreground/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      <LoadingButton type="submit" loading={isSubmitting} disabled={!isDirty}>
        Save Changes
      </LoadingButton>

      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{pendingRemoval}”?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from your hobbies when you save your profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoval}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
