import { act } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { render, screen } from "@tests/integration"

import { MemoryDemo } from "../memory-demo"
import { EXCHANGES } from "../memory-demo-script"

const preferReducedMotion = (reduce: boolean) => {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: reduce && query.includes("reduce"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList
  )
}

describe("MemoryDemo", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("describes itself once to screen readers and hides the animation", () => {
    preferReducedMotion(false)
    render(<MemoryDemo />)

    const demo = screen.getByRole("img", { name: /Example conversation/ })
    expect(demo.children).toHaveLength(2)
    for (const panel of demo.children) {
      expect(panel).toHaveAttribute("aria-hidden", "true")
    }
  })

  it("plays the conversation over time", () => {
    preferReducedMotion(false)
    render(<MemoryDemo />)
    expect(screen.queryByText(EXCHANGES[0].question)).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(300))
    expect(screen.getByText(EXCHANGES[0].question)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText("Searching your entries…")).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(4000))
    expect(screen.getByText(EXCHANGES[0].answer)).toBeInTheDocument()
  })

  it("shows one finished exchange and stays still when motion is reduced", () => {
    preferReducedMotion(true)
    render(<MemoryDemo />)

    expect(screen.getByText(EXCHANGES[0].answer)).toBeInTheDocument()
    expect(screen.getByText(/^Remembered Rainy walk/)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(20_000))
    expect(screen.getByText(EXCHANGES[0].answer)).toBeInTheDocument()
    expect(screen.queryByText(EXCHANGES[1].question)).not.toBeInTheDocument()
  })
})
