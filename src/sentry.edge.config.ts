import * as Sentry from "@sentry/nextjs"

import { sharedSentryOptions } from "@/lib/sentry-options"

// Only used if code ever opts into the Edge runtime — the auth proxy
// (`proxy.ts`) runs on Node.js and uses sentry.server.config.ts.
Sentry.init({
  ...sharedSentryOptions,
})
