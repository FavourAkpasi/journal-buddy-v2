# CLAUDE.md

JournalBuddy — an AI journaling companion. Users write rich-text journal
entries; each entry is embedded with Gemini and stored in Supabase (pgvector),
so an AI chat can answer with context from past entries (RAG).

## Critical: Next.js version

This uses **Next.js 16.5** with React 19.3, which is newer than most training
data. Before writing framework code, read the relevant guide in
`node_modules/next/dist/docs/` and heed deprecation notices (e.g. `middleware`
is now `proxy`). `AGENTS.md` at the repo root is managed by `next dev` — commit
its changes, don't hand-edit between its markers.

@../AGENTS.md

## Commands

```bash
npm run dev            # Next.js dev server on http://localhost:3000 (Turbopack)
npm run build          # Production build (same as Vercel runs)
npm run start          # Serve the production build
npm run lint           # ESLint (flat config: next/core-web-vitals + next/typescript)
npm run typecheck      # tsc --noEmit
npm run format         # Prettier write on all ts/tsx (format:check to verify only)
npm run test           # Vitest run (once)
npm run test:watch     # Vitest watch
npm run test:coverage  # Vitest + v8 coverage → coverage/ (fails below thresholds)
npm run doctor         # React Doctor full scan (0–100 health score)
npm run reembed        # Re-embed all entries (dry run; -- --apply to write; needs SUPABASE_SERVICE_ROLE_KEY)
```

Run a single test file or filter:

```bash
npx vitest run "src/app/api/chat/__tests__/route.test.ts"
npx vitest run -t "private mode"
```

Add shadcn/ui components with `npx shadcn@latest add <name>` — they land in
`src/components/ui` (style `new-york`, Radix primitives, lucide icons).

## Stack

- **Next.js 16.5 (App Router) + React 19.3**, TypeScript strict. Path aliases:
  `@/*` → `src/*`, `@tests/*` → `tests/*`.
- **Supabase** — Postgres + pgvector + Auth (email/password and Google OAuth),
  via `@supabase/ssr`. Schema, RLS policies, signup trigger and the
  `match_documents` vector search live in `supabase/schema.sql`.
- **Vercel AI SDK v7** + `@ai-sdk/google` (Gemini) for chat (`generateText`),
  inspirations (`generateText` + `Output.object` with a zod schema) and
  embeddings (`embed`). v7 is ESM-only and needs Node 22+; check APIs against
  `node_modules/ai/docs/` (e.g. the system prompt is `instructions`, not
  `system`; `generateObject` is deprecated).
- **UI** — Tailwind CSS v4, shadcn/ui, Tiptap editor (`src/components/editor.tsx`),
  `next-themes`, Sonner toasts, react-hook-form + zod for forms.
- **Observability** — Sentry (`@sentry/nextjs`) + Vercel Speed Insights.

See the `architecture` skill (`.claude/skills/architecture/SKILL.md`) for how
data flows through the app.

## Rules

- **Server first.** Mutations are Server Actions in an `actions.ts` next to the
  route that uses them. The only route handlers are `src/app/api/chat/route.ts`
  and the scheduled `src/app/api/keep-alive/route.ts` (see Deploy). Every
  page/action/handler (except keep-alive, which has no user) calls `getAuthUser()` (`@/lib/supabase/auth`)
  first and returns `{ error: "Not authenticated" }` (or 401) when there's no
  user — run it alongside `createClient()` in a `Promise.all`. Never call
  `supabase.auth.getUser()` in server code: it's a round trip to Supabase Auth
  every time, while `getAuthUser` verifies the token locally and is cached per
  request. After `auth.updateUser`, call `auth.refreshSession()` so the token
  (and so the sidebar) carries the new metadata.
- **Always scope queries to the user** with `.eq("user_id", user.id)` even
  though RLS also enforces it — defence in depth.
- **Supabase clients**: `@/lib/supabase/server` in server code,
  `@/lib/supabase/client` in client components. Never import the server client
  into a `"use client"` file.
- **Embeddings**: only ever embed through `src/lib/ai/embeddings.ts`
  (`embedEntry` for entries, `embedQuery` for chat search) — never call `embed`
  directly. It pins the model (`gemini-embedding-001`), the 768 dims of
  `entries.embedding` and the retrieval task types; mixing any of them makes
  similarity search silently return garbage. If you change any of them, run
  `npm run reembed` against production afterwards. Derive plain text from
  entry HTML with `htmlToPlainText` (`src/lib/html-to-text.ts`).
- **Secrets**: only `NEXT_PUBLIC_*` vars may be read in client code.
  `GOOGLE_GENERATIVE_AI_API_KEY` and `SENTRY_AUTH_TOKEN` are server/build only.
  Document every new var in `.env.example`.
- **Journal content is sensitive**: never log entry or message content, never
  send it to Sentry (`sendDefaultPii: false`, replays mask all text). Every AI
  SDK call passes `telemetry: PRIVATE_TELEMETRY` (`@/lib/ai/telemetry`): v7
  emits telemetry by default, and this makes the SDK strip prompts and replies
  before Sentry sees them.
- **Never render stored or generated text as raw HTML.** The user's chat
  messages and entry excerpts render as text. The AI's replies render as
  Markdown through `Markdown` (`@/components/markdown`): no raw HTML, unsafe
  link targets dropped, images shown as alt text only. The entry page renders
  entry HTML only through `sanitizeEntryHtml` (`src/lib/sanitize-entry-html.ts`)
  in a Server Component — extend its allowlist when you add an editor
  extension. Security headers (no framing, `nosniff`) live in `next.config.ts`.
- **Rich text styles** come from `@tailwindcss/typography` (`@plugin` in
  `globals.css`): wrap rendered rich text in `prose prose-sm
  dark:prose-invert max-w-none`.
- **Links that look like buttons**: `<Button asChild><Link …/></Button>` —
  never a `<Button>` inside a `<Link>` (nested interactive elements). A
  clickable card uses a stretched title link (`after:absolute after:inset-0`)
  with its other actions above it (`relative z-10`); see `entries-view.tsx`.
  Anything clickable is a `<button>` or a link, never a `div` with `onClick`.
- **Classnames**: always `cn()` from `@/lib/utils` — no template-literal
  concatenation.
- **No nested ternaries** — use early returns or a named helper.
- **Avoid `useEffect`** unless syncing with something external; derive values
  during render instead.
- **Every form uses react-hook-form + zod.** Render a real
  `<form onSubmit={handleSubmit(onSubmit)} noValidate>` so Enter submits, with
  the zod schema in `zodResolver`. Never use `<form action={…}>` or `useState`
  for field values. Build the server action's `FormData` from the validated
  values. Examples: `profile/profile-form.tsx` and `new-entry-form.tsx`.
  - **Submit button:** `<LoadingButton type="submit" loading={isSubmitting}>`.
  - **Editing existing data** (profile, edit entry, settings): disable the
    button while `!isDirty`, and `reset(values)` after a successful save so it
    disables again.
  - **Creating new data:** use `mode: "onChange"` and disable while `!isValid`.
  - **Non-input fields** (Tiptap, Switch, lists) go through `Controller` or
    `setValue(…, { shouldDirty: true })`. The entry editor is
    `EntryEditorField`, and the entry schema lives in `src/lib/entry-form.ts`.
- **Other buttons that send a request** must show a spinner and be disabled
  while it's in flight: `LoadingButton` with `loading`. Deletes use
  `ConfirmDeleteButton`.
- **Client `try/catch` around server actions**: call `unstable_rethrow(error)`
  (from `next/navigation`) first in the `catch` — an action that `redirect()`s
  rejects on the client with a redirect error Next must handle. Reset loading
  flags in `finally`.
- **Loading states for pages**: every dashboard page that fetches on the server
  gets a `loading.tsx` next to it. Build it from `@/components/page-skeletons`
  (`PageSkeleton`, `HeaderSkeleton`, `CardGridSkeleton`, `TextLinesSkeleton`)
  so it mirrors the page's layout. `(dashboard)/loading.tsx` is the fallback.
- **Types**: Supabase row shapes live in `src/types/database.ts` (hand-written,
  keep in sync with `supabase/schema.sql`); the auth user is `User` from
  `@supabase/supabase-js`.
- **Unused vars**: prefix with `_`. **No `any`** — `@typescript-eslint/no-explicit-any`
  is an error.

## Code style

- Prettier (`.prettierrc`): no semicolons, double quotes, 2-space indent, 80
  cols, trailing commas `es5`, Tailwind class sorting. CI runs `format:check`,
  so run `npm run format` before pushing. `src/components/ui` is in
  `.prettierignore` (see the shadcn exception below).
- **Arrow functions over `function` declarations** for code we author, including
  page/layout default exports (`const Page = () => {}` + `export default Page`).
- **Declare the prop type above the component and destructure inside**:
  ```ts
  type EntryCardProps = { entry: Entry; onDelete: (id: string) => void }
  const EntryCard = ({ entry, onDelete }: EntryCardProps) => { … }
  ```
- **Imports**: external packages first, a blank line, then `@/…` (then
  `@tests/…`), then relative imports.
- **Exception: shadcn-generated primitives** in `src/components/ui/` keep their
  upstream style so re-running `npx shadcn add …` doesn't fight local edits.

## Testing

- **Vitest + Testing Library** (jsdom by default). Config in
  `vitest.config.mts`; global setup in `tests/setup.ts`; shared helpers in
  `tests/integration/`.
- Tests live in `__tests__/` folders next to the code, one file per module:
  `src/**/__tests__/*.test.{ts,tsx}`.
- **Import the test API (`describe`, `it`, `expect`, `vi`, …) from `"vitest"`**
  — `vi.mock` hoisting breaks if `vi` comes from anywhere else. Import helpers
  (`renderWithProviders`, `createSupabaseMock`, `formDataOf`, RTL's `screen`…)
  from `@tests/integration`.
- **Loading states**: hold a request in flight with `deferred()` from
  `@tests/integration`, assert the button is disabled/`aria-busy`, then
  `resolve` it.
- **Components**: render with `renderWithProviders` (TanStack Query with a fresh
  no-retry client + next-themes). It returns a `user` from `userEvent.setup()`.
  Prefer `userEvent` over `fireEvent`; select by role/label before text.
- **Server actions / route handlers**: put `// @vitest-environment node` on the
  first line, `vi.mock("@/lib/supabase/server")` and resolve `createClient` to
  `createSupabaseMock(...).client`. The fake records every query — assert with
  `supabase.queriesFor("entries")[0].argsOf("insert")`. Mock `ai` and
  `@ai-sdk/google` so no test ever calls Gemini.
- Coverage thresholds in `vitest.config.mts` are a floor set just under current
  coverage — raise them when you add tests; never lower them to get green.
- **Database**: `supabase/__tests__/` loads the real `supabase/schema.sql`
  (and migrations) into PGlite — in-memory Postgres + pgvector — via
  `createTestDatabase()` from `@tests/integration/postgres`, which stubs
  `auth.users`, `auth.uid()` and the `authenticated` role. Use `asUser(id, fn)`
  to run with RLS on. `@electric-sql/pglite` and `-pgvector` are pinned to
  matching exact versions — bump them together.
- No E2E (Playwright) yet.

## Dependencies

- `npm audit` should stay at 0. Prefer updating within the current major
  (`npm update --save`); a major upgrade gets its own PR.
- `package.json` `overrides` pins `postcss-selector-parser` to `^6.1.6` under
  `@tailwindcss/typography`, which pins a vulnerable 6.0.10 exactly (build-time
  only). Drop it once typography depends on a fixed version.

## Quality gates

After React changes run the `react-doctor` skill's regression check
(`npx react-doctor@latest --verbose --scope changed`) and don't let the score
drop. Before committing: `npm run typecheck && npm run lint && npm run test`.

## CI

`.github/workflows/ci.yml` runs on PRs and pushes to `main`:

- `checks` — typecheck, lint, `format:check`, `test:coverage` (uploads coverage artifact).
- `build` — `npm run build` with Sentry secrets (source-map upload skips when
  they're absent, e.g. forks).
- `baseline` (PRs only) — coverage of the target branch, for the delta.
- `report` (PRs only) — posts the coverage comment via
  `davelosert/vitest-coverage-report-action`. It is the only job with
  `pull-requests: write` and never runs `npm ci`.

Actions are pinned to commit SHAs — bump the SHA and the `# vX` comment
together. Require both `Typecheck, lint & test` and `Build` in branch
protection.

## Observability (Sentry)

- Sentry project: `journal-buddy` (org from `SENTRY_ORG`; SDK `@sentry/nextjs` v11).
- `src/instrumentation.ts` (server/edge registration + `onRequestError`),
  `src/instrumentation-client.ts`, `src/sentry.{server,edge}.config.ts`, and
  `src/app/global-error.tsx`. Disabled when `NEXT_PUBLIC_SENTRY_DSN` is unset.
- **All three inits spread `sharedSentryOptions` from
  `src/lib/sentry-options.ts`** — DSN, `environment` (`NEXT_PUBLIC_VERCEL_ENV`
  → `NODE_ENV`), traces (1.0 in dev, 0.1 otherwise) and the privacy lockdown in
  `dataCollection`: no HTTP bodies, cookies, AI inputs/outputs, DB payloads,
  stack-frame variables or OAuth `code` param. v11 collects all of those **by
  default**; never loosen them — they'd ship journal content to Sentry.
- AI agent tracing (`vercelAIIntegration`) is on by default with tracing and
  records model/tokens/latency only (on AI SDK 7 it reads the native
  `ai:telemetry` channel; `dataCollection.genAI` and each call's
  `PRIVATE_TELEMETRY` both keep content out). Logs (`Sentry.logger`) need no
  config.
- Replays: 10% of sessions + 100% on error, all text masked, media blocked.
- `next.config.ts` wraps the config with `withSentryConfig` (imported from
  `@sentry/nextjs/config`) for source-map upload, reading `SENTRY_ORG` /
  `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN`; the release is the git SHA.
- Errors caught and swallowed in actions are **not** reported automatically.
  Call `reportError(error, { action: "area.step" })` from
  `@/lib/report-error`, never `Sentry.captureException` or `console.*`
  directly. It drops Supabase row `details` and error `cause` chains, which can
  quote journal text, and logs one line. In tests, mock `@/lib/report-error`
  and assert on it.
- Don't add a Sentry `tunnelRoute` without excluding it in `proxy.ts`'s
  matcher — the auth proxy would redirect it to `/login`.

## Deploy (Vercel)

Git-connected: merging to `main` deploys Production; every PR gets a Preview.
Production is served at `https://journalbuddy.akpasi.com` (custom domain on the
Vercel-registered `akpasi.com`); `journal-buddy-v2.vercel.app` still works.
Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`GOOGLE_GENERATIVE_AI_API_KEY` and the Sentry vars in Vercel → Settings →
Environment Variables. `NEXT_PUBLIC_*` vars are inlined at build time — changing
them needs a redeploy. In Supabase → Authentication → URL Configuration:
- Set the Site URL to `https://journalbuddy.akpasi.com`.
- Under Redirect URLs, allow `<prod>/**`, `http://localhost:3000/**` and the
  Vercel preview wildcard (`https://*-<team-slug>.vercel.app/**`). Without
  them, auth emails and Google sign-in fall back to the Site URL.

Auth redirects are built in `src/lib/auth-redirect.ts` (see the architecture
skill).

**Keep-alive schedule.** Free Supabase projects pause after a week without
activity. `vercel.json` declares a Vercel Schedule, `supabase-keep-alive`
(daily at 06:00 UTC, up to 15 min jitter on Hobby), whose private function
target is `src/app/api/keep-alive/route.ts`. It's wrapped in `handleSchedule`
from `@vercel/schedules` and runs one head-only count via `pingDatabase`
(`src/lib/supabase/keep-alive.ts`). Only Vercel's scheduler can invoke it, so
there's no `CRON_SECRET`; it's excluded from `proxy.ts`'s matcher. Keep the
schedule name stable — renaming it resets its history. Check runs with
`vercel schedules executions list supabase-keep-alive` or the project's
Schedules tab.
