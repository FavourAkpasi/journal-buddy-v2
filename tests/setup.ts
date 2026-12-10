import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach, vi } from "vitest"

// --- jsdom gaps -------------------------------------------------------------
// jsdom implements none of these, but Radix primitives, next-themes and the
// sidebar's `useIsMobile` hook rely on them.

// Server-side tests opt into `// @vitest-environment node`, where there is no
// window to patch.
if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  class MockObserver {
    observe = vi.fn()
    unobserve = vi.fn()
    disconnect = vi.fn()
    takeRecords = vi.fn(() => [])
  }

  vi.stubGlobal("IntersectionObserver", MockObserver)
  vi.stubGlobal("ResizeObserver", MockObserver)

  Element.prototype.scrollIntoView = vi.fn()
  // Radix pointer-capture APIs used by Select/Dropdown in jsdom.
  Element.prototype.hasPointerCapture = vi.fn(() => false)
  Element.prototype.releasePointerCapture = vi.fn()
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
