import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"

const nextConfig: NextConfig = {
  /* config options here */
}

// Wraps the build to upload source maps so Sentry stack traces are readable.
// Upload is skipped automatically when SENTRY_AUTH_TOKEN isn't set (local, forks,
// previews).
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Keep local builds quiet; log in CI.
  silent: !process.env.CI,
  // Upload a wider set of client bundles so traces resolve through them.
  widenClientFileUpload: true,
  // Don't send build telemetry to Sentry.
  telemetry: false,
})
