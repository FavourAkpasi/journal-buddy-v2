import { vi } from "vitest"

/**
 * A minimal, chainable fake of the Supabase client for testing server actions
 * and route handlers without a database.
 *
 * Every `from(table)` call returns a query builder whose filter methods
 * (`select`, `insert`, `eq`, `order`, …) are `vi.fn`s that return the builder,
 * and which resolves (when awaited, or via `.single()`) to the result
 * registered for that table. Inspect `supabase.queries` to assert on what was
 * written or filtered.
 *
 * ```ts
 * const supabase = createSupabaseMock({
 *   tables: { entries: { data: { id: "e1" }, error: null } },
 * })
 * vi.mocked(createClient).mockResolvedValue(supabase.client as never)
 * ```
 */

export type QueryResult = {
  data?: unknown
  error?: unknown
  /** For `select(…, { count: "exact" })`. */
  count?: number | null
}

type TableResult = QueryResult | ((query: MockQuery) => QueryResult)

export type MockUser = {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}

type SupabaseMockOptions = {
  /** The signed-in user. Pass `null` for a signed-out session. */
  user?: MockUser | null
  /** Result per table — static, or computed from the recorded query. */
  tables?: Record<string, TableResult>
  /** Result per RPC function name. */
  rpc?: Record<string, QueryResult>
}

const BUILDER_METHODS = [
  "select",
  "insert",
  "update",
  "upsert",
  "delete",
  "eq",
  "neq",
  "in",
  "order",
  "limit",
  "range",
] as const

type BuilderMethod = (typeof BUILDER_METHODS)[number]

export type MockQuery = {
  table: string
  calls: { method: BuilderMethod | "single"; args: unknown[] }[]
  /** Args of the first call to `method`, if any. */
  argsOf: (method: BuilderMethod) => unknown[] | undefined
}

export const TEST_USER: MockUser = { id: "user-1", email: "test@example.com" }

export const createSupabaseMock = ({
  user = TEST_USER,
  tables = {},
  rpc = {},
}: SupabaseMockOptions = {}) => {
  const queries: MockQuery[] = []

  const resultFor = (query: MockQuery): QueryResult => {
    const entry = tables[query.table] ?? { data: null, error: null }
    return typeof entry === "function" ? entry(query) : entry
  }

  const from = vi.fn((table: string) => {
    const query: MockQuery = {
      table,
      calls: [],
      argsOf: (method) => query.calls.find((c) => c.method === method)?.args,
    }
    queries.push(query)

    const builder: Record<string, unknown> = {}
    for (const method of BUILDER_METHODS) {
      builder[method] = vi.fn((...args: unknown[]) => {
        query.calls.push({ method, args })
        return builder
      })
    }
    builder.single = vi.fn(() => {
      query.calls.push({ method: "single", args: [] })
      return Promise.resolve(resultFor(query))
    })
    builder.then = (
      resolve: (value: QueryResult) => unknown,
      reject?: (reason: unknown) => unknown
    ) => Promise.resolve(resultFor(query)).then(resolve, reject)

    return builder
  })

  const client = {
    from,
    rpc: vi.fn((fn: string) =>
      Promise.resolve(rpc[fn] ?? { data: null, error: null })
    ),
    auth: {
      getUser: vi.fn(() => Promise.resolve({ data: { user }, error: null })),
      // What `getAuthUser` (src/lib/supabase/auth.ts) reads: the user's id is
      // the token's `sub`. A signed-out session has no claims.
      getClaims: vi.fn(() =>
        Promise.resolve({
          data: user
            ? {
                claims: {
                  sub: user.id,
                  email: user.email,
                  user_metadata: user.user_metadata ?? {},
                },
              }
            : null,
          error: null,
        })
      ),
      refreshSession: vi.fn(() =>
        Promise.resolve({ data: { session: null, user }, error: null })
      ),
      updateUser: vi.fn(() => Promise.resolve({ data: {}, error: null })),
      signInWithPassword: vi.fn(() => Promise.resolve({ error: null })),
      signUp: vi.fn(() => Promise.resolve({ error: null })),
      resend: vi.fn(() => Promise.resolve({ data: {}, error: null })),
      signOut: vi.fn(() => Promise.resolve({ error: null })),
      signInWithOAuth: vi.fn(() =>
        Promise.resolve({ data: { url: null }, error: null })
      ),
      exchangeCodeForSession: vi.fn(() => Promise.resolve({ error: null })),
      verifyOtp: vi.fn(() => Promise.resolve({ data: {}, error: null })),
    },
  }

  /** All recorded queries against `table`, in call order. */
  const queriesFor = (table: string) => queries.filter((q) => q.table === table)

  return { client, queries, queriesFor }
}
