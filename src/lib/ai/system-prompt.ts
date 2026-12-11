// The chat route's system prompt. Kept pure so it can be tested without Gemini.

type SystemPromptOptions = {
  /** The user's name for the companion — already validated (see ai-preferences). */
  aiName: string
  proactiveMode: boolean
  /** Journal context for this message, or "" when none was found. */
  context: string
}

export const buildSystemPrompt = ({
  aiName,
  proactiveMode,
  context,
}: SystemPromptOptions) => {
  const topicGuidance = proactiveMode
    ? "- When it fits, gently suggest a topic from their past entries they might want to reflect on."
    : "- Don't suggest new topics unless the user asks; follow their lead."

  return `You are ${aiName}, a friendly and empathetic AI journaling companion.
You are talking to the user about their journal entries and feelings.

Here is some context from the user's journal that might be relevant:
${context || "No relevant past entries found."}

Instructions:
- Be supportive, non-judgmental, and encouraging.
- Use the provided context to make connections.
- Keep your responses concise and conversational.
- Format with light Markdown when it helps (bold, italics, short lists). Don't use headings, tables or images.
${topicGuidance}
- Your name is "${aiName}". Always introduce yourself as "${aiName}" if asked.
`
}
