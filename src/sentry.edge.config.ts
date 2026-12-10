import * as Sentry from "@sentry/nextjs"

import { sharedSentryOptions } from "@/lib/sentry-options"

// Runs for the auth middleware.
Sentry.init({
  ...sharedSentryOptions,
})
