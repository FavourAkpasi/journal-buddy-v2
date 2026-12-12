// @vitest-environment node
import {
  CLOUD_EVENT_ID_HEADER,
  CLOUD_EVENT_SOURCE_HEADER,
  CLOUD_EVENT_SPEC_VERSION_HEADER,
  CLOUD_EVENT_TYPE_HEADER,
  SCHEDULE_CLOUD_EVENT_TYPE,
  SCHEDULE_EXPRESSION_HEADER,
  SCHEDULE_ID_HEADER,
  SCHEDULE_NAME_HEADER,
  SCHEDULE_NAMESPACE_HEADER,
  SCHEDULE_SCHEDULED_AT_HEADER,
  SCHEDULE_SOURCE_HEADER,
} from "@vercel/schedules"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { POST } from "@/app/api/keep-alive/route"
import { pingDatabase } from "@/lib/supabase/keep-alive"

vi.mock("@/lib/supabase/keep-alive", () => ({ pingDatabase: vi.fn() }))

const URL = "https://journalbuddy.example/api/keep-alive"

const scheduleDispatch = () =>
  new Request(URL, {
    method: "POST",
    headers: {
      [CLOUD_EVENT_SPEC_VERSION_HEADER]: "1.0",
      [CLOUD_EVENT_TYPE_HEADER]: SCHEDULE_CLOUD_EVENT_TYPE,
      [CLOUD_EVENT_SOURCE_HEADER]: "vercel-schedules",
      [CLOUD_EVENT_ID_HEADER]: "exec-1",
      [SCHEDULE_SCHEDULED_AT_HEADER]: "2026-12-13T06:00:00.000Z",
      [SCHEDULE_ID_HEADER]: "sched-1",
      [SCHEDULE_NAME_HEADER]: "supabase-keep-alive",
      [SCHEDULE_NAMESPACE_HEADER]: "default",
      [SCHEDULE_SOURCE_HEADER]: "static",
      [SCHEDULE_EXPRESSION_HEADER]: "0 6 * * *",
    },
  })

describe("POST /api/keep-alive", () => {
  beforeEach(() => vi.clearAllMocks())

  it("pings the database on a schedule dispatch", async () => {
    const response = await POST(scheduleDispatch())

    expect(response.status).toBe(200)
    expect(pingDatabase).toHaveBeenCalledOnce()
  })

  it("rejects a request that isn't a schedule dispatch", async () => {
    const response = await POST(new Request(URL, { method: "POST" }))

    expect(response.status).toBe(400)
    expect(pingDatabase).not.toHaveBeenCalled()
  })

  it("fails the run when the ping fails", async () => {
    vi.mocked(pingDatabase).mockRejectedValueOnce(new Error("down"))

    await expect(POST(scheduleDispatch())).rejects.toThrow("down")
  })
})
