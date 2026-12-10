"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

const aiPreferencesSchema = z.object({
  aiName: z
    .string()
    .refine((name) => name.trim().length > 0, "Give your companion a name.")
    .refine(
      (name) => name.trim().length <= 40,
      "Keep the name under 40 characters."
    ),
  proactiveMode: z.boolean(),
})

type AiPreferencesValues = z.infer<typeof aiPreferencesSchema>

// NOTE: these preferences aren't persisted yet — saving only confirms locally.
export const AiPreferencesForm = () => {
  const {
    control,
    formState: { errors, isDirty },
    handleSubmit,
    register,
    reset,
  } = useForm<AiPreferencesValues>({
    resolver: zodResolver(aiPreferencesSchema),
    defaultValues: { aiName: "JournalBuddy", proactiveMode: true },
  })

  const onSubmit = (values: AiPreferencesValues) => {
    toast.success("Preferences saved")
    reset(values)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>AI Companion</CardTitle>
          <CardDescription>
            Customize how JournalBuddy interacts with you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ai-name">AI Name</Label>
            <Input
              id="ai-name"
              placeholder="e.g. JournalBuddy"
              aria-invalid={errors.aiName ? true : undefined}
              {...register("aiName")}
            />
            {errors.aiName ? (
              <p className="text-sm text-destructive">
                {errors.aiName.message}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                What would you like to call your AI companion?
              </p>
            )}
          </div>

          <div className="flex items-center justify-between space-x-2">
            <Label
              htmlFor="proactive-mode"
              className="flex flex-col items-start space-y-1"
            >
              <span>Proactive Mode</span>
              <span className="leading-snug font-normal text-muted-foreground">
                Allow the AI to suggest topics based on your recent activity.
              </span>
            </Label>
            <Controller
              name="proactiveMode"
              control={control}
              render={({ field }) => (
                <Switch
                  id="proactive-mode"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={!isDirty}>
            Save Changes
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
