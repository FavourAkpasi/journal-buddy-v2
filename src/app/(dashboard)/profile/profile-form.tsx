"use client"

import { useState, type KeyboardEvent } from "react"
import type { User } from "@supabase/supabase-js"
import { Plus, X } from "lucide-react"
import { toast } from "sonner"

import { SubmitButton } from "@/components/loading-button"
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
import type { Profile } from "@/types/database"

import { updateProfile } from "./actions"

type ProfileFormProps = { user: User; profile: Profile | null }

export const ProfileForm = ({ user, profile }: ProfileFormProps) => {
  const [hobbies, setHobbies] = useState<string[]>(
    profile?.preferences?.hobbies ?? []
  )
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
    setHobbies((current) => [...current, normalizeHobby(draft)])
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
    setHobbies((current) => current.filter((h) => h !== pendingRemoval))
    setIsConfirmOpen(false)
  }

  const onSubmit = async (formData: FormData) => {
    const result = await updateProfile(formData)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success(result.success)
    }
  }

  return (
    <form action={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={user.email} disabled />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fullName">Full Name</Label>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={profile?.full_name || ""}
          placeholder="e.g. John Doe"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="age">Age</Label>
        <Input
          id="age"
          name="age"
          type="number"
          min={1}
          max={120}
          step={1}
          defaultValue={profile?.preferences?.age || ""}
          placeholder="e.g. 25"
        />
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
                <input type="hidden" name="hobbies" value={hobby} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <SubmitButton>Save Changes</SubmitButton>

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
