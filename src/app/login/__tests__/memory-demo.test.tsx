import { act } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { render, screen } from "@tests/integration"

import { MemoryDemo } from "../memory-demo"
import { EXCHANGES, timelineFor } from "../memory-demo-script"

const times = timelineFor(EXCHANGES[0])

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

  it("types the question, sends it and plays the reply over time", () => {
    preferReducedMotion(false)
    render(<MemoryDemo />)
    expect(screen.getByText("Message JournalBuddy")).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(times.typeAt + 200))
    expect(screen.queryByText("Message JournalBuddy")).not.toBeInTheDocument()
    expect(screen.queryByText(EXCHANGES[0].question)).not.toBeInTheDocument()

    act(() => vi.advanceTimersByTime(times.sendAt - times.typeAt - 150))
    expect(screen.getByText(EXCHANGES[0].question)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(times.scanAt - times.sendAt + 200))
    expect(screen.getByText("Searching your entries…")).toBeInTheDocument()
    expect(screen.getByText("Message JournalBuddy")).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(times.doneAt - times.scanAt))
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
