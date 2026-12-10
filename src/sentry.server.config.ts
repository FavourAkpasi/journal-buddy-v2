import * as Sentry from "@sentry/nextjs"

import { sharedSentryOptions } from "@/lib/sentry-options"

// Errors, tracing and AI agent tracing (`vercelAIIntegration` is on by default
// with tracing, recording model/tokens/latency — inputs/outputs are disabled in
// the shared options).
Sentry.init({
  ...sharedSentryOptions,
})
