import { describe, expect, it } from "vitest"

import { buildSystemPrompt } from "../system-prompt"

describe("buildSystemPrompt", () => {
  it("uses the AI's name for its identity and introduction", () => {
    const prompt = buildSystemPrompt({
      aiName: "Sage",
      proactiveMode: true,
      context: "",
    })

    expect(prompt).toMatch(/^You are Sage, /)
    expect(prompt).toContain('Always introduce yourself as "Sage" if asked.')
    expect(prompt).not.toContain("JournalBuddy")
  })

  it("includes the journal context, or says there is none", () => {
    const options = { aiName: "Sage", proactiveMode: true }

    expect(
      buildSystemPrompt({ ...options, context: "Title: Rainy day" })
    ).toContain("Title: Rainy day")
    expect(buildSystemPrompt({ ...options, context: "" })).toContain(
      "No relevant past entries found."
    )
  })

  it("only suggests topics in proactive mode", () => {
    const base = { aiName: "Sage", context: "" }

    expect(buildSystemPrompt({ ...base, proactiveMode: true })).toContain(
      "gently suggest a topic"
    )
    expect(buildSystemPrompt({ ...base, proactiveMode: false })).toContain(
      "Don't suggest new topics unless the user asks"
    )
  })

  it("asks for light Markdown, which the chat renders", () => {
    const prompt = buildSystemPrompt({
      aiName: "Sage",
      proactiveMode: true,
      context: "",
    })

    expect(prompt).toContain("Format with light Markdown")
    expect(prompt).toContain("Don't use headings, tables or images.")
  })
})
