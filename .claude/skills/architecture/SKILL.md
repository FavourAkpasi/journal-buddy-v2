---
name: architecture
description: How JournalBuddy is wired — auth/session flow, server actions, the RAG chat pipeline, embeddings, the Supabase schema and RLS. Use when adding a feature that touches data or AI, changing the schema, or answering "how does X work".
---

# JournalBuddy architecture

Next.js 16 App Router app on Vercel, backed by Supabase (Postgres + pgvector +
Auth) and Google Gemini via the Vercel AI SDK.

## Routes

| Route                                 | Files                                                                       | Notes                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `/login`                              | `src/app/login/{page,auth-card,memory-demo,actions}.ts(x)`                  | Landing page: pitch + scripted `MemoryDemo` + `AuthCard` (email/password, `signInWithGoogle`)               |
| `/auth/callback`                      | `src/app/auth/callback/route.ts`                                            | PKCE: exchanges the OAuth/email `code` for a session → safe `next`                                          |
| `/auth/confirm`                       | `src/app/auth/confirm/route.ts`                                             | Email `token_hash` → `verifyOtp` → safe `next` (works on any device)                                        |
| `/auth/auth-code-error`               | `src/app/auth/auth-code-error/page.tsx`                                     | Where both auth routes send a failed or expired link                                                        |
| `/`                                   | `(dashboard)/page.tsx`, `new-entry-form.tsx`, `actions.ts`                  | New entry — Tiptap editor → `createEntry`                                                                   |
| `/entries`                            | `(dashboard)/entries/*`                                                     | Grid/list of entries (plain-text excerpts, built on the server), delete (`deleteEntry`)                     |
| `/entries/[id]`, `/entries/[id]/edit` | `(dashboard)/entries/[id]/*`, `entries/edit-actions.ts`                     | View (stored HTML through `sanitizeEntryHtml`, on the server) / edit (`updateEntry`)                        |
| `/chat`                               | `(dashboard)/chat/{page,data,chat-view,chat-message-bubble}.tsx`            | Server page loads AI name, messages and entry → `ChatView`; `?chatId=` resumes, `?entryId=` about one entry |
| `/discussions`                        | `(dashboard)/discussions/*`                                                 | Saved chats (`getAllChats`, `deleteChat`)                                                                   |
| `/inspirations`                       | `(dashboard)/inspirations/*`                                                | `generateInspirations` → 3 personalised prompts                                                             |
| `/profile`                            | `(dashboard)/profile/*`                                                     | Name / age / hobbies → `profiles.preferences`                                                               |
| `/settings`                           | `(dashboard)/settings/{page,settings-view,ai-preferences-form,actions}.tsx` | Theme (next-themes); AI name + proactive mode → `updateAiPreferences`                                       |
| `POST /api/chat`                      | `src/app/api/chat/route.ts`                                                 | Route handler — RAG + generation                                                                            |
| `POST /api/keep-alive`                | `src/app/api/keep-alive/route.ts`                                           | Private Vercel Schedule target — daily database ping (see below)                                            |

`/login` is also the public landing page. `page.tsx` is a Server Component
laying out the pitch (its verb cycles in `RotatingWord`), a `ThemeSwitcher`
(`src/components/theme-switcher.tsx`), `AuthCard` and `MemoryDemo`.
`AuthCard` has one `react-hook-form` form per tab; both panels stay mounted in
one grid cell (the hidden one `inert`) so the card never changes height, and a
sent sign-up swaps in `CheckEmail`. `MemoryDemo` is a scripted, looping chat +
memory map that never touches real data or the AI. Its timeline is pure
(`memory-demo-script.ts`: `advance` ticks the clock, `frameAt` derives what to
draw, `timelineFor` gives each beat's time). Map positions are in
`MAP_WIDTH × MAP_HEIGHT` units rendered as percentages, so it scales to any
width. Motion uses the `animate-*` keyframes and the `bg-grid` utility in
`globals.css`, and honours `prefers-reduced-motion` via
`usePrefersReducedMotion` (a still frame, `motion-reduce:` classes).

`(dashboard)/layout.tsx` wraps every signed-in page in the sidebar shell
(`src/components/app-sidebar.tsx`).

## Auth & session

- `proxy.ts` (repo root; Next.js 16's renamed `middleware`, Node.js runtime) →
  `updateSession` in `src/lib/supabase/middleware.ts`:
  `getClaims()` refreshes the Supabase session cookie when it's about to
  expire, and **redirects any signed-out request to `/login`** unless the path
  starts with `/login` or `/auth`. Static assets are excluded by the matcher.
  Its `setAll` also copies the cache headers `@supabase/ssr` (0.10+) passes
  (`Cache-Control: private, no-store…`) onto the response, so a CDN never
  caches a response that sets auth cookies.
- **Who's signed in:** `getAuthUser()` (`src/lib/supabase/auth.ts`) →
  `{ id, email, user_metadata }` from the verified access token
  (`auth.getClaims()`), wrapped in React `cache` so the dashboard layout and the
  page share one check per request. With the project's **asymmetric JWT signing
  keys** the signature is checked locally against the cached JWKS — no Auth
  request per check. (On the legacy symmetric secret `getClaims` falls back to
  a `getUser()` round trip.) The token is trusted until it expires — the same
  trust the database applies under RLS. Its `user_metadata` is a snapshot, so
  `updateProfile` refreshes the session after `auth.updateUser`.
- Server code uses `createClient()` from `src/lib/supabase/server.ts` (cookie-
  bound, per request); client components use `src/lib/supabase/client.ts`.
- **Auth redirects** go through `src/lib/auth-redirect.ts`. `signup` and
  `signInWithGoogle` send Supabase `<siteOrigin>/auth/callback`, taken from the
  request's `Origin` header, so Production, Previews and localhost each come
  back to themselves. Never build it from `NEXT_PUBLIC_SUPABASE_URL`. Supabase
  only honours URLs in Auth → URL Configuration → Redirect URLs and otherwise
  falls back to the Site URL. `next` query params always pass through
  `safeNextPath`, which blocks open redirects.
- The default email template's link (`{{ .ConfirmationURL }}`) lands on
  `/auth/callback?code=…`. That needs the PKCE verifier cookie from the
  browser that signed up. If the "Confirm signup" template links to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` instead,
  the link works on any device.
- A Postgres trigger (`handle_new_user`) creates the `profiles` row on signup
  from `auth.users.raw_user_meta_data` (`full_name`, `avatar_url`).

## Data model (`supabase/schema.sql`)

- `profiles` (id = `auth.users.id`) — `full_name`, `avatar_url`,
  `preferences jsonb` (`{ age, hobbies[], ai_name, proactive_mode }` — the
  profile and settings forms each _merge_ into it via `readPreferences`), `stats jsonb` (unused so far).
- `entries` — `title`, `content` (**HTML** from Tiptap), `tags text[]`
  (unused), `embedding vector(768)`.
- `chats` — `title`, `is_private`; `messages` — `chat_id`, `role`
  (`user`|`assistant`), `content`. Deleting a chat cascades to its messages.
- RLS on all four tables: users can only touch their own rows (messages via
  their chat).
- `match_documents(query_embedding, match_threshold, match_count)` — cosine
  similarity search over the **caller's** entries (`user_id = auth.uid()`, on
  top of RLS), skipping entries without an embedding, best match first.
- `handle_new_user` (security definer, pinned `search_path`) +
  `on_auth_user_created` trigger create the `profiles` row on signup.
- `supabase/schema.sql` is the full schema for a **new** project;
  `supabase/migrations/*.sql` are idempotent changes for the **existing**
  database, run in the Supabase SQL editor.

## Entry write path

`NewEntryForm` / `EditForm` (client) send `title`, `content` (HTML) and
`plainText` (editor text, used for embedding) as `FormData` →
`createEntry` / `updateEntry` (server actions):

1. `getAuthUser()` → reject if signed out.
2. `embedEntry(title, plainText)` from `src/lib/ai/embeddings.ts`
   (`gemini-embedding-001`, 768 dims, task type `RETRIEVAL_DOCUMENT`). When
   `plainText` is missing (e.g. a title-only edit) it's derived from the HTML
   with `htmlToPlainText`.
3. Insert/update the row with the embedding, scoped by `user_id`.
4. `revalidatePath` the affected routes.

## Chat (RAG) path — `POST /api/chat`

Body: `{ message: { content }, chatId, entryId?, isPrivate }`.

1. `getAuthUser()` → 401 if signed out.
2. Context:
   - `entryId` given → load that one entry (scoped by `user_id`).
   - otherwise → `embedQuery(message)` (same model and size, task type
     `RETRIEVAL_QUERY`) and call
     `rpc("match_documents", { match_threshold: 0.5, match_count: 5 })`.
     Failures are swallowed — the chat still answers without context.
3. If not private: upsert the `chats` row (duplicate-key `23505` ignored) and
   insert the user message.
4. `generateText({ model: google("gemini-2.5-flash"), system, prompt })` —
   the system prompt comes from `buildSystemPrompt` (`src/lib/ai/system-prompt.ts`):
   the user's AI name and proactive mode (read in parallel with the RAG search,
   defaults via `resolveAiPreferences`) + context. **Not streamed**;
   returns `{ assistantMessage: { id, role, content } }` JSON.
5. If not private: insert the assistant message.

Private Mode writes nothing to the database. Only the latest user message is
sent to the model (no multi-turn history in the prompt).

The page (`chat/page.tsx`) does everything before the first paint: a missing or
invalid `chatId` is replaced by a server `redirect` to a fresh UUID (keeping
`entryId`); then the AI name, the chat's messages and the entry (as plain text)
load in parallel through `chat/data.ts` — plain server functions, not Server
Actions, so the browser can't call them. `ChatView` is keyed by `chatId`. A new
chat about an entry shows the entry and, once on mount, posts the opening
prompt (`useEffectEvent` + a ref, so Strict Mode doesn't send it twice).
The user's messages render as text; the AI's as Markdown through
`@/components/markdown` (no raw HTML, no images). The system prompt asks for
light Markdown.

## Keep-alive

Free Supabase projects pause after a week of inactivity. The static Vercel
Schedule `supabase-keep-alive` in `vercel.json` runs daily at 06:00 UTC and
invokes `src/app/api/keep-alive/route.ts` privately (`schedule/v1beta`
trigger, `handleSchedule` from `@vercel/schedules`). It calls `pingDatabase`
(`src/lib/supabase/keep-alive.ts`): an anon, session-less head-only count on
`profiles` that reads no rows under RLS. Failures go to `reportError` and fail
the run. The route is excluded from the `proxy.ts` matcher.

## Re-embedding (backfill)

`scripts/reembed-entries.ts` (`npm run reembed`) re-embeds every entry with
`embedEntry` + `htmlToPlainText` using the Supabase service role key. Dry run by
default; `-- --apply` writes. Run it whenever the embedding model, size or task
type changes.

## Inspirations

`generateInspirations` reads the profile + 3 most recent entry titles and calls
`generateText` with `output: Output.object(...)`: a zod schema of exactly 3
`{ title, description }` prompts, read back from `result.output`.

## State

- Server state: server actions + `revalidatePath`; TanStack Query is provided
  (`src/providers/query-provider.tsx`) but barely used.
- `src/lib/store.ts` (zustand) is a placeholder.

## Adding a feature that touches data

1. Schema change → update `supabase/schema.sql` (tables + RLS policies) **and**
   add an idempotent `supabase/migrations/<timestamp>_<name>.sql` for the live
   database; test both in `supabase/__tests__/schema.test.ts` (PGlite); run the
   migration in the Supabase SQL editor after merge.
2. Server action in the route's `actions.ts`: `getAuthUser()` guard, user-scoped
   query, `revalidatePath`, return `{ success } | { error }`.
3. Client component calls the action, toasts the result.
4. Tests: `__tests__/actions.test.ts` with `createSupabaseMock` (see
   CLAUDE.md → Testing).
