import { describe, expect, it } from "vitest"

import {
  advance,
  CLEAR_MS,
  ENTRIES,
  EXCHANGES,
  exchangeLength,
  frameAt,
  START,
  STILL,
  TICK_MS,
  timelineFor,
  type DemoState,
} from "../memory-demo-script"

const times = timelineFor(EXCHANGES[0])

const runUntil = (stop: (state: DemoState) => boolean) => {
  let state = START
  for (let i = 0; i < 10_000 && !stop(state); i++) state = advance(state)
  return state
}

describe("advance", () => {
  it("moves the clock one tick within an exchange", () => {
    expect(advance({ step: 0, t: 100 })).toEqual({ step: 0, t: 100 + TICK_MS })
  })

  it("moves to the next exchange when one finishes", () => {
    const end = exchangeLength(EXCHANGES[0])
    expect(advance({ step: 0, t: end })).toEqual({ step: 1, t: 0 })
  })

  it("loops back to the start after the fade-out", () => {
    expect(advance({ step: EXCHANGES.length, t: CLEAR_MS })).toEqual(START)
  })
})

describe("frameAt", () => {
  it("starts with an empty thread and an idle map", () => {
    const frame = frameAt(START)
    expect(frame.history).toEqual([])
    expect(frame.question).toBeNull()
    expect(frame.answer).toBeNull()
    expect(frame.mapStatus).toBe("idle")
    expect(frame.nodes.some((node) => node.matched)).toBe(false)
  })

  it("types the question into the composer, then sends it", () => {
    const typing = frameAt({ step: 0, t: times.typeAt + 200 })
    expect(typing.draft.length).toBeGreaterThan(0)
    expect(EXCHANGES[0].question.startsWith(typing.draft)).toBe(true)
    expect(typing.question).toBeNull()

    const ready = frameAt({ step: 0, t: times.sendAt - TICK_MS })
    expect(ready.draft).toBe(EXCHANGES[0].question)

    const sent = frameAt({ step: 0, t: times.sendAt })
    expect(sent.draft).toBe("")
    expect(sent.question).toBe(EXCHANGES[0].question)
  })

  it("scans one entry at a time while typing, then locks onto the matches", () => {
    const scanning = frameAt({ step: 0, t: times.scanAt + 300 })
    expect(scanning.typing).toBe(true)
    expect(scanning.scanning).toBe(true)
    expect(scanning.status).toBe("Searching your entries…")
    expect(scanning.nodes.filter((node) => node.scanning)).toHaveLength(1)

    const locked = frameAt({ step: 0, t: times.lockAt + 100 })
    expect(locked.scanning).toBe(false)
    expect(locked.mapStatus).toBe("3 matched")
    expect(
      locked.nodes.filter((node) => node.matched).map((node) => node.label)
    ).toEqual(["Rainy walk", "Morning run", "Pottery class"])
  })

  it("streams the answer, then names the entries it used", () => {
    const streaming = frameAt({ step: 0, t: times.streamAt + 200 })
    expect(streaming.status).toBe("Typing…")
    expect(EXCHANGES[0].answer.startsWith(streaming.answer ?? "x")).toBe(true)
    expect(streaming.answer?.length).toBeLessThan(EXCHANGES[0].answer.length)

    const finished = frameAt(STILL)
    expect(finished.answer).toBe(EXCHANGES[0].answer)
    expect(finished.receipt).toBe(
      "Remembered Rainy walk (Mar 18), Morning run (Mar 21), Pottery class (Apr 2)"
    )
  })

  it("keeps earlier exchanges in the thread, at most the last two", () => {
    const third = frameAt({ step: 2, t: 0 })
    expect(third.history.map((m) => m.text)).toEqual([
      EXCHANGES[0].question,
      EXCHANGES[0].answer,
      EXCHANGES[1].question,
      EXCHANGES[1].answer,
    ])

    const clearing = frameAt({ step: EXCHANGES.length, t: 0 })
    expect(clearing.clearing).toBe(true)
    expect(clearing.history[0].text).toBe(EXCHANGES[1].question)
  })

  it("only ever matches entries that exist", () => {
    for (const exchange of EXCHANGES) {
      for (const hit of exchange.hits) expect(ENTRIES[hit]).toBeDefined()
    }
  })

  it("reaches the fade-out and loops", () => {
    const clearing = runUntil((state) => state.step === EXCHANGES.length)
    expect(clearing.t).toBe(0)
    expect(advance({ ...clearing, t: CLEAR_MS })).toEqual(START)
  })
})
