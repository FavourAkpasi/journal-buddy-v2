import type { BrowserOptions } from "@sentry/nextjs"

/**
 * Sentry options shared by the client, server and edge SDK inits.
 *
 * JournalBuddy handles private journal entries and chats, so data collection
 * is locked down: no request/response bodies (entries and messages travel in
 * them), no AI prompts or completions, no cookies (Supabase session), no stack
 * frame local variables, and no OAuth `code` query param. Errors, traces and
 * AI-call metadata (model, tokens, latency) still flow.
 */

const isDev = process.env.NODE_ENV === "development"

export const sharedSentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // "production" | "preview" | "development" on Vercel (system env var, exposed
  // to the browser by default); falls back to NODE_ENV locally.
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,

  // Sample every trace locally so verification is easy; 10% in production.
  tracesSampleRate: isDev ? 1.0 : 0.1,

  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: { deny: ["cookie", "authorization"] },
      response: false,
    },
    httpBodies: [],
    urlQueryParams: { deny: ["code"] },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    stackFrameVariables: false,
  },
} satisfies BrowserOptions
