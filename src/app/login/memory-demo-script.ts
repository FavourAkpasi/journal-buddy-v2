/**
 * The scripted conversation the login page's demo plays. Pure data and pure
 * functions: `advance` moves the clock one tick, `frameAt` turns a moment into
 * everything the demo draws. No real entries or AI calls are involved.
 */

export type DemoEntry = {
  label: string
  date: string
  /** Position on the 260×320 memory map, in px. */
  x: number
  y: number
}

export type Exchange = { question: string; answer: string; hits: number[] }

export const MAP_WIDTH = 260
export const MAP_HEIGHT = 320
const CENTER = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 }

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

const QUESTION_AT = 200
const SCAN_AT = 700
const LOCK_AT = 2100
const STREAM_AT = 2300
const CHAR_MS = 18
const RECEIPT_DELAY = 200
const HOLD_MS = 2200
const SCAN_STEP_MS = 110
/** How long the finished thread takes to fade out before it starts again. */
export const CLEAR_MS = 900

const answerDoneAt = (exchange: Exchange) =>
  STREAM_AT + exchange.answer.length * CHAR_MS

export const exchangeLength = (exchange: Exchange) =>
  answerDoneAt(exchange) + HOLD_MS

/** `step` is the exchange playing; `step === EXCHANGES.length` is the fade-out. */
export type DemoState = { step: number; t: number }

export const START: DemoState = { step: 0, t: 0 }

/** A still frame for visitors who prefer reduced motion: one full exchange. */
export const STILL: DemoState = {
  step: 0,
  t: answerDoneAt(EXCHANGES[0]) + RECEIPT_DELAY,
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

export type NodeFrame = DemoEntry & {
  matched: boolean
  scanning: boolean
  /** The line from the centre to the entry; 0 while not matched. */
  rayLength: number
  rayAngle: number
}

export type Frame = {
  clearing: boolean
  status: string
  mapStatus: string
  /** Earlier exchanges, already complete. */
  history: Message[]
  question: string | null
  typing: boolean
  answer: string | null
  receipt: string | null
  nodes: NodeFrame[]
}

const toMessages = (exchange: Exchange): Message[] => [
  { role: "user", text: exchange.question },
  { role: "assistant", text: exchange.answer },
]

const statusFor = (t: number, exchange: Exchange) => {
  if (t >= SCAN_AT && t < LOCK_AT) return "Searching your entries…"
  if (t >= STREAM_AT && t < answerDoneAt(exchange)) return "Typing…"
  return "Your companion · rename it in Settings"
}

const mapStatusFor = (t: number, exchange: Exchange) => {
  if (t >= SCAN_AT && t < LOCK_AT) return "scanning"
  if (t >= LOCK_AT) return `${exchange.hits.length} matched`
  return "idle"
}

export const frameAt = ({ step, t }: DemoState): Frame => {
  const clearing = step >= EXCHANGES.length
  const exchange = EXCHANGES[Math.min(step, EXCHANGES.length - 1)]
  // Keep the last two exchanges' messages; older ones have scrolled away.
  const history = EXCHANGES.slice(0, step).flatMap(toMessages).slice(-4)

  if (clearing) {
    return {
      clearing,
      status: "Your companion · rename it in Settings",
      mapStatus: "idle",
      history,
      question: null,
      typing: false,
      answer: null,
      receipt: null,
      nodes: ENTRIES.map((entry) => ({
        ...entry,
        matched: false,
        scanning: false,
        rayLength: 0,
        rayAngle: 0,
      })),
    }
  }

  const scanning = t >= SCAN_AT && t < LOCK_AT
  const locked = t >= LOCK_AT
  const scanIndex = Math.floor((t - SCAN_AT) / SCAN_STEP_MS) % ENTRIES.length
  const doneAt = answerDoneAt(exchange)
  const shownChars = Math.max(1, Math.floor((t - STREAM_AT) / CHAR_MS))

  return {
    clearing,
    status: statusFor(t, exchange),
    mapStatus: mapStatusFor(t, exchange),
    history,
    question: t >= QUESTION_AT ? exchange.question : null,
    typing: t >= SCAN_AT && t < STREAM_AT,
    answer: t >= STREAM_AT ? exchange.answer.slice(0, shownChars) : null,
    receipt:
      t >= doneAt + RECEIPT_DELAY
        ? `Remembered ${exchange.hits
            .map((i) => `${ENTRIES[i].label} (${ENTRIES[i].date})`)
            .join(", ")}`
        : null,
    nodes: ENTRIES.map((entry, i) => {
      const matched = locked && exchange.hits.includes(i)
      const dx = entry.x - CENTER.x
      const dy = entry.y - CENTER.y
      return {
        ...entry,
        matched,
        scanning: scanning && i === scanIndex,
        rayLength: matched ? Math.round(Math.hypot(dx, dy) - 8) : 0,
        rayAngle: Math.round((Math.atan2(dy, dx) * 180) / Math.PI),
      }
    }),
  }
}
