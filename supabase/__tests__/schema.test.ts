// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { createTestDatabase, vec768 } from "@tests/integration/postgres"

const MIGRATION = "20261210130000_fix_signup_trigger_and_match_documents.sql"
const ADA = "11111111-1111-1111-1111-111111111111"
const BOB = "22222222-2222-2222-2222-222222222222"

type Db = Awaited<ReturnType<typeof createTestDatabase>>
let t: Db

const signUp = (id: string, email: string, meta: object = {}) =>
  t.db.query(
    "insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)",
    [id, email, JSON.stringify(meta)]
  )

const addEntry = (userId: string, title: string, embedding: string | null) =>
  t.db.query(
    "insert into public.entries (user_id, title, content, embedding) values ($1, $2, $3, $4)",
    [userId, title, `<p>${title}</p>`, embedding]
  )

const matchDocuments = (query: string, threshold = 0.5, count = 5) =>
  t.db.query<{ title: string; similarity: number }>(
    "select title, similarity from public.match_documents($1, $2, $3)",
    [query, threshold, count]
  )

const profileIds = async () =>
  (await t.db.query<{ id: string }>("select id from public.profiles order by id"))
    .rows.map((r) => r.id)

beforeEach(async () => {
  t = await createTestDatabase()
}, 30_000)

afterEach(async () => {
  await t.db.close()
})

describe("signup trigger", () => {
  it("creates a profile from the new user's metadata", async () => {
    await signUp(ADA, "ada@example.com", {
      full_name: "Ada Lovelace",
      avatar_url: "https://example.com/ada.png",
    })

    const { rows } = await t.db.query(
      "select id, email, full_name, avatar_url from public.profiles"
    )
    expect(rows).toEqual([
      {
        id: ADA,
        email: "ada@example.com",
        full_name: "Ada Lovelace",
        avatar_url: "https://example.com/ada.png",
      },
    ])
  })
})

describe("match_documents", () => {
  beforeEach(async () => {
    await signUp(ADA, "ada@example.com")
    await signUp(BOB, "bob@example.com")
    await addEntry(ADA, "Ada close", vec768(0, 0.1))
    await addEntry(ADA, "Ada far", vec768(5))
    await addEntry(ADA, "Ada unembedded", null)
    await addEntry(BOB, "Bob close", vec768(0))
  })

  it("returns only the caller's entries above the threshold, best first", async () => {
    const { rows } = await t.asUser(ADA, () => matchDocuments(vec768(0)))

    expect(rows.map((r) => r.title)).toEqual(["Ada close"])
    expect(rows[0].similarity).toBeGreaterThan(0.99)
  })

  it("filters by user even when RLS is bypassed (defence in depth)", async () => {
    await t.db.exec(
      `select set_config('request.jwt.claim.sub', '${BOB}', false)`
    )

    const { rows } = await matchDocuments(vec768(0))

    expect(rows.map((r) => r.title)).toEqual(["Bob close"])
  })

  it("returns nothing for an anonymous caller", async () => {
    const { rows } = await matchDocuments(vec768(0))
    expect(rows).toEqual([])
  })

  it("respects match_count", async () => {
    const { rows } = await t.asUser(ADA, () => matchDocuments(vec768(0), -1, 1))
    expect(rows).toHaveLength(1)
  })
})

describe("row level security", () => {
  it("only lets users read their own entries", async () => {
    await signUp(ADA, "ada@example.com")
    await signUp(BOB, "bob@example.com")
    await addEntry(ADA, "Ada's", vec768(0))
    await addEntry(BOB, "Bob's", vec768(0))

    const { rows } = await t.asUser(ADA, () =>
      t.db.query<{ title: string }>("select title from public.entries")
    )

    expect(rows.map((r) => r.title)).toEqual(["Ada's"])
  })
})

describe(`migration ${MIGRATION}`, () => {
  it("backfills profiles for users who signed up without the trigger", async () => {
    await t.db.exec("drop trigger on_auth_user_created on auth.users")
    await signUp(ADA, "ada@example.com", { full_name: "Ada" })
    await signUp(BOB, "bob@example.com")
    expect(await profileIds()).toEqual([])

    await t.migrate(MIGRATION)

    expect(await profileIds()).toEqual([ADA, BOB])
    const { rows } = await t.db.query<{ full_name: string }>(
      "select full_name from public.profiles where id = $1",
      [ADA]
    )
    expect(rows[0].full_name).toBe("Ada")
  })

  it("restores the trigger for future signups", async () => {
    await t.db.exec("drop trigger on_auth_user_created on auth.users")

    await t.migrate(MIGRATION)
    await signUp(ADA, "ada@example.com")

    expect(await profileIds()).toEqual([ADA])
  })

  it("is safe to run twice", async () => {
    await signUp(ADA, "ada@example.com")

    await t.migrate(MIGRATION)
    await t.migrate(MIGRATION)

    expect(await profileIds()).toEqual([ADA])
  })
})
