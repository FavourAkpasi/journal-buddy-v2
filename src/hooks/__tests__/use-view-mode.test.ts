import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { useViewMode } from "@/hooks/use-view-mode"

describe("useViewMode", () => {
  afterEach(() => localStorage.clear())

  it("defaults to grid", () => {
    const { result } = renderHook(() => useViewMode("entries-view"))
    expect(result.current[0]).toBe("grid")
  })

  it("reads a saved preference", () => {
    localStorage.setItem("entries-view", "list")
    const { result } = renderHook(() => useViewMode("entries-view"))
    expect(result.current[0]).toBe("list")
  })

  it("ignores an invalid saved value", () => {
    localStorage.setItem("entries-view", "carousel")
    const { result } = renderHook(() => useViewMode("entries-view"))
    expect(result.current[0]).toBe("grid")
  })

  it("persists changes and updates every hook using the same key", () => {
    const first = renderHook(() => useViewMode("entries-view"))
    const second = renderHook(() => useViewMode("entries-view"))

    act(() => first.result.current[1]("list"))

    expect(localStorage.getItem("entries-view")).toBe("list")
    expect(first.result.current[0]).toBe("list")
    expect(second.result.current[0]).toBe("list")
  })

  it("keeps separate preferences per key", () => {
    const entries = renderHook(() => useViewMode("entries-view"))
    const chats = renderHook(() => useViewMode("discussions-view"))

    act(() => entries.result.current[1]("list"))

    expect(chats.result.current[0]).toBe("grid")
  })
})
