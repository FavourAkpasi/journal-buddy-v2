"use client"

import { unstable_rethrow } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { LoadingButton } from "@/components/loading-button"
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
import {
  DEFAULT_AI_NAME,
  MAX_AI_NAME_LENGTH,
  aiPreferencesSchema,
  type AiPreferences,
} from "@/lib/ai-preferences"

import { updateAiPreferences } from "./actions"

type AiPreferencesFormProps = { defaultValues: AiPreferences }

export const AiPreferencesForm = ({
  defaultValues,
}: AiPreferencesFormProps) => {
  const {
    control,
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<AiPreferences>({
    resolver: zodResolver(aiPreferencesSchema),
    defaultValues,
  })

  const onSubmit = async (values: AiPreferences) => {
    try {
      const result = await updateAiPreferences(values)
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
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>AI Companion</CardTitle>
          <CardDescription>
            Customize how your AI companion talks with you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ai-name">AI Name</Label>
            <Input
              id="ai-name"
              placeholder={`e.g. ${DEFAULT_AI_NAME}`}
              maxLength={MAX_AI_NAME_LENGTH}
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
          <LoadingButton
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty}
          >
            Save Changes
          </LoadingButton>
        </CardFooter>
      </Card>
    </form>
  )
}
