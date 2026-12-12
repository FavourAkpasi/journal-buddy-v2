# JournalBuddy

An AI journaling companion. Write journal entries in a rich-text editor, then
talk them through with an AI that remembers what you've written: every entry is
embedded, so the chat can answer with context from your past entries.

**Live:** [journalbuddy.akpasi.com](https://journalbuddy.akpasi.com)

## Features

- **Journal** — write and edit entries in a rich-text editor (Tiptap), browse
  them as a grid or list.
- **Chat with context** — the AI searches your entries by meaning (vector
  search) and answers with what's relevant. Start a chat about one specific
  entry from its page.
- **Private mode** — a chat that's never saved to the database.
- **Discussions** — saved chats to pick up later.
- **Inspirations** — writing prompts generated from your profile and recent
  entries.
- **Your AI** — give it a name, and choose whether it suggests topics from
  your past entries or follows your lead.
- **Accounts** — email/password or Google sign-in, light and dark themes.

## Tech stack

| Area          | Tools                                                                           |
| ------------- | ------------------------------------------------------------------------------- |
| App           | Next.js 16 (App Router), React 19, TypeScript                                   |
| Data and auth | Supabase: Postgres, pgvector, Auth, row-level security                          |
| AI            | Vercel AI SDK 7 with Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001`) |
| UI            | Tailwind CSS v4, shadcn/ui, Tiptap, react-hook-form + zod                       |
| Quality       | Vitest, Testing Library, PGlite (schema tests), ESLint, Prettier                |
| Operations    | Vercel, Sentry, Vercel Speed Insights, GitHub Actions                           |

## How it works

```
Write an entry ──▶ server action ──▶ Gemini embedding ──▶ entries row + vector
                                                              │
Ask in chat ────▶ /api/chat ──▶ embed the question ──▶ match_documents (top 5)
                                                              │
                         Gemini answer ◀── system prompt + matching entries
```

- Every page, server action and the chat route checks the signed-in user first,
  and every query is scoped to that user. Row-level security enforces the same
  rule in the database, including the vector search.
- Entry HTML is sanitised on the server before it's shown, and the AI's replies
  render as Markdown without raw HTML.
- Journal text is never logged or sent to Sentry.

A deeper tour (routes, auth flow, data model, RAG pipeline) is in
[`.claude/skills/architecture/SKILL.md`](.claude/skills/architecture/SKILL.md).

## Getting started

### Prerequisites

- Node.js 22.18 or newer (the re-embed script runs TypeScript directly).
- A [Supabase](https://supabase.com) project (the free plan works).
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

### 1. Install

```bash
git clone https://github.com/FavourAkpasi/journal-buddy-v2.git
cd journal-buddy-v2
npm install
```

### 2. Set up Supabase

1. **Schema:** open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
   It enables pgvector and creates the tables, row-level security policies,
   the signup trigger and the `match_documents` search function.
   (`supabase/migrations/` holds fixes for databases created from an older
   version of the schema; a new project doesn't need them.)
2. **Redirect URLs:** under Authentication → URL Configuration, set the Site
   URL to your production URL and allow `http://localhost:3000/**` (plus your
   production and preview URLs once deployed). Sign-up emails and Google
   sign-in only return to URLs on this list.
3. **Confirmation email (recommended):** in Authentication → Emails →
   Confirm signup, point the link at
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`, so
   it works when opened on a different device from the one that signed up.
4. **Google sign-in (optional):** enable Google under Authentication →
   Providers with an OAuth client from Google Cloud. Its authorised redirect
   URI is `https://<project-ref>.supabase.co/auth/v1/callback`.
5. **Signing keys (recommended):** in Project Settings → JWT Keys, migrate the
   legacy secret and rotate to an asymmetric key. The app then checks sign-ins
   locally instead of calling Supabase on every request. Don't revoke the
   legacy secret while you use the legacy `anon` key.

### 3. Environment variables

```bash
cp .env.example .env.local
```

| Variable                                            | Where to find it                                       |
| --------------------------------------------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`                          | Supabase → Project Settings → Data API                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                     | Supabase → Project Settings → API Keys (legacy `anon`) |
| `GOOGLE_GENERATIVE_AI_API_KEY`                      | Google AI Studio. Server-only, keep it secret.         |
| `NEXT_PUBLIC_SENTRY_DSN`                            | Optional. Leave empty to turn Sentry off.              |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Optional, build-time source-map upload.                |

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), sign up, and write your
first entry.

## Scripts

| Command                 | What it does                                        |
| ----------------------- | --------------------------------------------------- |
| `npm run dev`           | Dev server on port 3000                             |
| `npm run build`         | Production build                                    |
| `npm run start`         | Serve the production build                          |
| `npm run typecheck`     | TypeScript check                                    |
| `npm run lint`          | ESLint                                              |
| `npm run format`        | Prettier (`format:check` only checks)               |
| `npm run test`          | Run the tests once (`test:watch` to watch)          |
| `npm run test:coverage` | Tests with coverage; fails below the thresholds     |
| `npm run doctor`        | React Doctor health score                           |
| `npm run reembed`       | Re-embed every entry (dry run; `-- --apply` writes) |

`npm run reembed` is only needed after changing the embedding model or its
settings. It updates every user's entries, so it needs the service role key,
passed inline and never stored:

```bash
SUPABASE_SERVICE_ROLE_KEY=… npm run reembed -- --apply
```

## Testing

```bash
npm run test
npx vitest run "src/app/api/chat/__tests__/route.test.ts"   # one file
```

- Tests sit in `__tests__/` folders next to the code they cover.
- Components render with Testing Library; server actions and the chat route
  run against a recorded fake Supabase client, and Gemini is always mocked.
- `supabase/__tests__/` loads the real schema into PGlite (Postgres with
  pgvector, in memory) to test row-level security, the signup trigger and the
  vector search.

CI (GitHub Actions) runs typecheck, lint, the format check, tests with coverage
and a production build on every pull request, and posts a coverage report.

## Project structure

```
proxy.ts                 Session refresh + redirect signed-out visitors to /login
src/app/
  (dashboard)/           Signed-in pages: entries, chat, discussions,
                         inspirations, profile, settings
  api/chat/route.ts      The chat endpoint (RAG + Gemini)
  auth/, login/          Sign-in, sign-up and email/OAuth callbacks
src/components/          App components; ui/ holds shadcn/ui primitives
src/lib/
  ai/                    Embeddings and the system prompt
  supabase/              Server/browser clients, session and auth helpers
supabase/                Schema, migrations and database tests
scripts/                 One-off maintenance scripts (re-embedding)
tests/                   Shared test setup and helpers
```

## Deploying

The app is built for [Vercel](https://vercel.com). Import the repository, add
the environment variables above under Settings → Environment Variables, and
deploy. Pushes to `main` go to production and every pull request gets a
preview. `NEXT_PUBLIC_*` values are baked in at build time, so redeploy after
changing them. Add the production and preview URLs to Supabase's redirect URLs
(step 2 above).

Free Supabase projects pause after a week without activity, so a daily
[Vercel Schedule](https://vercel.com/docs/schedules) (`vercel.json`) runs one
small query to keep the database awake.

## Contributing

Conventions for code, tests and security rules are in
[`.claude/CLAUDE.md`](.claude/CLAUDE.md). Before opening a pull request, run:

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test
```
