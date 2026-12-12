"use client"

import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { useMounted } from "@/hooks/use-mounted"
import { cn } from "@/lib/utils"

const OPTIONS = [
  { value: "light", label: "Light theme", Icon: Sun, pill: "translate-x-0" },
  {
    value: "system",
    label: "System theme",
    Icon: Monitor,
    pill: "translate-x-7",
  },
  { value: "dark", label: "Dark theme", Icon: Moon, pill: "translate-x-14" },
] as const

type ThemeSwitcherProps = { className?: string }

/**
 * Light / system / dark, as three toggle buttons with a sliding pill. The
 * stored theme is only known on the client, so nothing is selected until
 * mount (the control keeps its size, so nothing shifts).
 */
export const ThemeSwitcher = ({ className }: ThemeSwitcherProps) => {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  const selected = mounted
    ? OPTIONS.find((option) => option.value === theme)
    : undefined

  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn(
        "relative flex rounded-full border bg-muted/50 p-0.5",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 left-0.5 size-7 rounded-full bg-background shadow-sm ring-1 ring-border transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none",
          selected ? selected.pill : "opacity-0"
        )}
      />
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={selected?.value === value}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            "relative grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            selected?.value === value && "text-foreground"
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
