/**
 * The scripted conversation the login page's demo plays. Pure data and pure
 * functions: `advance` moves the clock one tick, `frameAt` turns a moment into
 * everything the demo draws. No real entries or AI calls are involved.
 */

export type DemoEntry = {
  label: string
  date: string
  /** Position on the memory map, in MAP_WIDTH × MAP_HEIGHT units (scaled to fit). */
  x: number
  y: number
}

export type Exchange = { question: string; answer: string; hits: number[] }

export const MAP_WIDTH = 260
export const MAP_HEIGHT = 320

export const ENTRIES: DemoEntry[] = [
  { label: "Launch week", date: "Mar 4", x: 55, y: 45 },
  { label: "New job offer", date: "Feb 11", x: 190, y: 40 },
  { label: "Moving day", date: "Jan 28", x: 210, y: 110 },
  { label: "Call with Mum", date: "Mar 9", x: 48, y: 140 },
  { label: "Rainy walk", date: "Mar 18", x: 210, y: 200 },
  { label: "Sunday dinner", date: "Mar 16", x: 58, y: 250 },
  { label: "Morning run", date: "Mar 21", x: 140, y: 292 },
  { label: "Pottery class", date: "Apr 2", x: 215, y: 268 },
]

export const EXCHANGES: Exchange[] = [
  {
    question: "When did I feel calm this month?",
    answer:
      "On your rainy walk, your morning runs, and at pottery class. You called that last one “the calmest hour of the week”.",
    hits: [4, 6, 7],
  },
  {
    question: "And what stressed me out?",
    answer:
      "Launch week, mostly. The job offer and the move landed at the same time.",
    hits: [0, 1, 2],
  },
  {
    question: "Who did I spend time with?",
    answer:
      "Your mum, on a long call, and friends at Sunday dinner. You didn’t want that evening to end.",
    hits: [3, 5],
  },
]

export const TICK_MS = 50

/** When the composer starts filling with the question. */
const TYPE_AT = 300
const TYPE_CHAR_MS = 38
/** The finished draft sits in the composer this long before it is sent. */
const SEND_PAUSE = 400
const SCAN_DELAY = 450
const SCAN_MS = 1400
const LOCK_TO_STREAM = 200
const CHAR_MS = 18
const RECEIPT_DELAY = 200
const HOLD_MS = 2200
const SCAN_STEP_MS = 110
/** How long the finished thread takes to fade out before it starts again. */
export const CLEAR_MS = 900

/** When each beat of an exchange happens, in ms from its start. */
export const timelineFor = (exchange: Exchange) => {
  const sendAt = TYPE_AT + exchange.question.length * TYPE_CHAR_MS + SEND_PAUSE
  const scanAt = sendAt + SCAN_DELAY
  const lockAt = scanAt + SCAN_MS
  const streamAt = lockAt + LOCK_TO_STREAM
  const doneAt = streamAt + exchange.answer.length * CHAR_MS
  return { typeAt: TYPE_AT, sendAt, scanAt, lockAt, streamAt, doneAt }
}

export const exchangeLength = (exchange: Exchange) =>
  timelineFor(exchange).doneAt + HOLD_MS

/** `step` is the exchange playing; `step === EXCHANGES.length` is the fade-out. */
export type DemoState = { step: number; t: number }

export const START: DemoState = { step: 0, t: 0 }

/** A still frame for visitors who prefer reduced motion: one full exchange. */
export const STILL: DemoState = {
  step: 0,
  t: timelineFor(EXCHANGES[0]).doneAt + RECEIPT_DELAY,
}

export const advance = ({ step, t }: DemoState): DemoState => {
  const next = t + TICK_MS
  if (step === EXCHANGES.length) {
    return next > CLEAR_MS ? START : { step, t: next }
  }
  return next > exchangeLength(EXCHANGES[step])
    ? { step: step + 1, t: 0 }
    : { step, t: next }
}

export type Message = { role: "user" | "assistant"; text: string }

export type NodeFrame = DemoEntry & { matched: boolean; scanning: boolean }

export type Frame = {
  clearing: boolean
  status: string
  mapStatus: string
  scanning: boolean
  /** What is in the composer, being typed; "" once sent. */
  draft: string
  /** Earlier exchanges, already complete. */
  history: Message[]
  question: string | null
  typing: boolean
  answer: string | null
  receipt: string | null
  nodes: NodeFrame[]
}

const IDLE_STATUS = "Your companion · rename it in Settings"

const toMessages = (exchange: Exchange): Message[] => [
  { role: "user", text: exchange.question },
  { role: "assistant", text: exchange.answer },
]

type Timeline = ReturnType<typeof timelineFor>

const statusFor = (t: number, times: Timeline) => {
  if (t >= times.scanAt && t < times.lockAt) return "Searching your entries…"
  if (t >= times.streamAt && t < times.doneAt) return "Typing…"
  return IDLE_STATUS
}

const mapStatusFor = (t: number, times: Timeline, exchange: Exchange) => {
  if (t >= times.scanAt && t < times.lockAt) return "scanning"
  if (t >= times.lockAt) return `${exchange.hits.length} matched`
  return "idle"
}

const draftFor = (t: number, times: Timeline, exchange: Exchange) => {
  if (t < times.typeAt || t >= times.sendAt) return ""
  const typed = Math.floor((t - times.typeAt) / TYPE_CHAR_MS) + 1
  return exchange.question.slice(0, typed)
}

export const frameAt = ({ step, t }: DemoState): Frame => {
  const clearing = step >= EXCHANGES.length
  const exchange = EXCHANGES[Math.min(step, EXCHANGES.length - 1)]
  // Keep the last two exchanges' messages; older ones have scrolled away.
  const history = EXCHANGES.slice(0, step).flatMap(toMessages).slice(-4)

  if (clearing) {
    return {
      clearing,
      status: IDLE_STATUS,
      mapStatus: "idle",
      scanning: false,
      draft: "",
      history,
      question: null,
      typing: false,
      answer: null,
      receipt: null,
      nodes: ENTRIES.map((entry) => ({
        ...entry,
        matched: false,
        scanning: false,
      })),
    }
  }

  const times = timelineFor(exchange)
  const scanning = t >= times.scanAt && t < times.lockAt
  const locked = t >= times.lockAt
  const scanIndex =
    Math.floor((t - times.scanAt) / SCAN_STEP_MS) % ENTRIES.length
  const shownChars = Math.max(1, Math.floor((t - times.streamAt) / CHAR_MS))

  return {
    clearing,
    status: statusFor(t, times),
    mapStatus: mapStatusFor(t, times, exchange),
    scanning,
    draft: draftFor(t, times, exchange),
    history,
    question: t >= times.sendAt ? exchange.question : null,
    typing: t >= times.scanAt && t < times.streamAt,
    answer: t >= times.streamAt ? exchange.answer.slice(0, shownChars) : null,
    receipt:
      t >= times.doneAt + RECEIPT_DELAY
        ? `Remembered ${exchange.hits
            .map((i) => `${ENTRIES[i].label} (${ENTRIES[i].date})`)
            .join(", ")}`
        : null,
    nodes: ENTRIES.map((entry, i) => ({
      ...entry,
      matched: locked && exchange.hits.includes(i),
      scanning: scanning && i === scanIndex,
    })),
  }
}
