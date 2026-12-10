import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { PGlite } from "@electric-sql/pglite"
import { vector } from "@electric-sql/pglite-pgvector"

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8")

/**
 * The bits of Supabase that supabase/schema.sql relies on: `auth.users`,
 * `auth.uid()` (read from the request's JWT `sub` claim), and the
 * `authenticated` role that API requests run as.
 */
const SUPABASE_STUB = `
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create role authenticated;
  grant usage on schema auth to authenticated;
  grant execute on function auth.uid() to authenticated;
`

const GRANTS = `
  grant usage on schema public to authenticated;
  grant all on all tables in schema public to authenticated;
  grant execute on all functions in schema public to authenticated;
`

/**
 * A fresh in-memory Postgres (PGlite + pgvector) with the real
 * supabase/schema.sql applied. Queries run as the superuser (RLS bypassed)
 * unless wrapped in `asUser`.
 */
export const createTestDatabase = async () => {
  const db = await PGlite.create({ extensions: { vector } })
  await db.exec(SUPABASE_STUB)
  await db.exec(read("supabase/schema.sql"))
  await db.exec(GRANTS)

  /** Runs `fn` as an API request from `userId` (role authenticated, RLS on). */
  const asUser = async <T>(userId: string, fn: () => Promise<T>) => {
    await db.exec(
      `set role authenticated; select set_config('request.jwt.claim.sub', '${userId}', false);`
    )
    try {
      return await fn()
    } finally {
      await db.exec(
        `reset role; select set_config('request.jwt.claim.sub', '', false);`
      )
    }
  }

  /** Runs a migration file from supabase/migrations as the superuser. */
  const migrate = (file: string) => db.exec(read(`supabase/migrations/${file}`))

  return { db, asUser, migrate }
}

/** A 768-dim pgvector literal pointing mostly along `axis`. */
export const vec768 = (axis: number, wobble = 0) =>
  `[${Array.from({ length: 768 }, (_, i) =>
    i === axis ? 1 : i === axis + 1 ? wobble : 0
  ).join(",")}]`
