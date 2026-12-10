import type { ReactElement, ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider } from "next-themes"
import { render, type RenderOptions } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

// Fresh client per render so no query cache leaks between tests, and no
// retries to slow failures down.
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

type ProvidersProps = {
  children: ReactNode
}

/**
 * Renders a component inside the app's real provider stack (TanStack Query +
 * next-themes) so hooks resolve. Always use this instead of RTL's raw `render`.
 * Returns a `user` from `userEvent.setup()` alongside the usual RTL queries.
 */
export const renderWithProviders = (
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) => {
  const queryClient = createTestQueryClient()

  const Wrapper = ({ children }: ProvidersProps) => (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light">
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  )

  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: Wrapper, ...options }),
  }
}

/** Builds a FormData from a plain object — server actions take FormData. */
export const formDataOf = (fields: Record<string, string>) => {
  const fd = new FormData()
  for (const [key, value] of Object.entries(fields)) fd.append(key, value)
  return fd
}

/**
 * A promise you settle by hand — for holding a request "in flight" to assert on
 * loading states, then finishing it.
 */
export const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => (resolve = res))
  return { promise, resolve }
}

export * from "./supabase"

// Re-exported so component tests get RTL from one place. Import the test API
// (`describe`, `it`, `expect`, `vi`, …) from "vitest" directly — `vi.mock`
// hoisting only works when `vi` comes from "vitest".
export * from "@testing-library/react"
export { default as userEvent } from "@testing-library/user-event"
