import { renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { useIsMobile } from "@/hooks/use-mobile"

const setWidth = (width: number) =>
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: width,
  })

describe("useIsMobile", () => {
  const original = window.innerWidth
  afterEach(() => setWidth(original))

  it("is true below the 768px breakpoint", () => {
    setWidth(500)
    expect(renderHook(() => useIsMobile()).result.current).toBe(true)
  })

  it("is false at or above the breakpoint", () => {
    setWidth(1024)
    expect(renderHook(() => useIsMobile()).result.current).toBe(false)
  })
})
