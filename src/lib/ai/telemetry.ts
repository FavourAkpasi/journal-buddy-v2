/**
 * Telemetry settings for every AI SDK call. AI SDK 7 emits telemetry by
 * default once an integration is registered (Sentry's `vercelAIIntegration`
 * is). Prompts and replies quote journal entries, so each call opts out of
 * recording them: the SDK then strips that content before any integration
 * sees the event. Model, token and latency data still flow. This backs up
 * `dataCollection.genAI` in `src/lib/sentry-options.ts`, which says the same.
 *
 * Keep this module free of `@/` imports: `embeddings.ts` imports it, and
 * `scripts/reembed-entries.ts` loads that directly with Node.
 */
export const PRIVATE_TELEMETRY = {
  recordInputs: false,
  recordOutputs: false,
} as const
