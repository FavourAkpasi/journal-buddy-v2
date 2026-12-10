import { useCallback, useSyncExternalStore } from "react"

export type ViewMode = "grid" | "list"

const DEFAULT_VIEW: ViewMode = "grid"
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

const isViewMode = (value: string | null): value is ViewMode =>
  value === "grid" || value === "list"

/**
 * A grid/list view preference persisted in localStorage under `storageKey`.
 * Reads through `useSyncExternalStore`, so the server render (and hydration)
 * uses the default and the client switches to the saved value without a
 * setState-in-effect.
 */
export const useViewMode = (storageKey: string) => {
  const view = useSyncExternalStore(
    subscribe,
    () => {
      const saved = localStorage.getItem(storageKey)
      return isViewMode(saved) ? saved : DEFAULT_VIEW
    },
    () => DEFAULT_VIEW
  )

  const setView = useCallback(
    (next: ViewMode) => {
      localStorage.setItem(storageKey, next)
      listeners.forEach((listener) => listener())
    },
    [storageKey]
  )

  return [view, setView] as const
}
