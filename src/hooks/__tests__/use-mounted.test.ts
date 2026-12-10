import { renderHook } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { createElement } from "react"
import { describe, expect, it } from "vitest"

import { useMounted } from "@/hooks/use-mounted"

const Probe = () => createElement("span", null, String(useMounted()))

describe("useMounted", () => {
  it("is false when rendered on the server", () => {
    expect(renderToString(createElement(Probe))).toContain("false")
  })

  it("is true on the client", () => {
    const { result } = renderHook(() => useMounted())
    expect(result.current).toBe(true)
  })
})
