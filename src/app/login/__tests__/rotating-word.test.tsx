import { act } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { render } from "@tests/integration"

import { RotatingWord, WORD_MS, WORDS } from "../rotating-word"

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

const activeWord = (container: HTMLElement) =>
  container.querySelector("[data-active]")?.textContent

describe("RotatingWord", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("gives screen readers one steady word", () => {
    preferReducedMotion(false)
    const { container } = render(<RotatingWord />)

    expect(container.querySelector(".sr-only")?.textContent?.trim()).toBe(
      `${WORDS[0]}.`
    )
    expect(container.querySelector("[aria-hidden]")).toBeInTheDocument()
  })

  it("cycles through the words and wraps around", () => {
    preferReducedMotion(false)
    const { container } = render(<RotatingWord />)
    expect(activeWord(container)).toBe(`${WORDS[0]}.`)

    act(() => vi.advanceTimersByTime(WORD_MS))
    expect(activeWord(container)).toBe(`${WORDS[1]}.`)

    act(() => vi.advanceTimersByTime(WORD_MS * (WORDS.length - 1)))
    expect(activeWord(container)).toBe(`${WORDS[0]}.`)
  })

  it("stays on the first word when motion is reduced", () => {
    preferReducedMotion(true)
    const { container } = render(<RotatingWord />)

    act(() => vi.advanceTimersByTime(WORD_MS * 3))
    expect(activeWord(container)).toBe(`${WORDS[0]}.`)
  })
})
