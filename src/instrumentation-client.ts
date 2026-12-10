import * as Sentry from "@sentry/nextjs"

import { sharedSentryOptions } from "@/lib/sentry-options"

Sentry.init({
  ...sharedSentryOptions,

  integrations: [
    // Journal entries are private: mask all text and block media in replays.
    Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
  ],

  // Replay 10% of sessions, plus every session that hits an error.
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
})

// Instruments App Router client-side navigations for tracing.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
