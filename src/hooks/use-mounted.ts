import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/**
 * `false` during SSR and hydration, `true` once running on the client. Use it
 * to gate UI that depends on client-only state (e.g. the resolved theme)
 * without a setState-in-effect round trip.
 */
export const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
