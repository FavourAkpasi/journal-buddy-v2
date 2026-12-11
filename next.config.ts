import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"

// Sent on every response. Nothing in the app is meant to be embedded, so no
// site may frame it (clickjacking); `frame-ancestors` is the modern control and
// X-Frame-Options covers older browsers.
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
]

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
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
