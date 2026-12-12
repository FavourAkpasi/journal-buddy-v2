import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const srcDir = fileURLToPath(new URL("./src", import.meta.url))
const testsDir = fileURLToPath(new URL("./tests", import.meta.url))

export default defineConfig({
  resolve: {
    // Mirrors the path aliases in tsconfig.json.
    alias: { "@tests": testsDir, "@": srcDir },
  },
  // Disable PostCSS for tests. Otherwise Vite's CSS transform tries to run the
  // app's Tailwind v4 pipeline on any imported stylesheet, which fails here.
  css: { postcss: { plugins: [] } },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: [
      "src/**/__tests__/**/*.test.{ts,tsx}",
      "scripts/**/__tests__/**/*.test.ts",
      "supabase/**/__tests__/**/*.test.ts",
    ],
    coverage: {
      provider: "v8",
      // `json-summary` + `json` are required by davelosert/vitest-coverage-report-action.
      reporter: ["text", "json", "json-summary"],
      reportOnFailure: true,
      reportsDirectory: "coverage",
      include: ["src/**"],
      exclude: [
        "**/__tests__/**",
        "**/*.d.ts",
        // shadcn-generated primitives — upstream code, not ours to cover.
        "src/components/ui/**",
        // Sentry wiring — config, not logic.
        "src/instrumentation*.ts",
        "src/sentry.*.config.ts",
      ],
      // A floor, not a target: set just under the current numbers so coverage
      // can only go up. Ratchet these up as tests are added.
      thresholds: {
        statements: 84,
        branches: 80,
        functions: 81,
        lines: 84,
      },
    },
  },
})
