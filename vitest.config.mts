import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    environment: "node",
    exclude: ["**/node_modules/**", "**/dist/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.ts", "src/**/*.tsx"],
      exclude: ["src/**/*.d.ts", "src/**/index.ts", "src/tests/**"],
    },
    // `yarn test` runs both; `yarn test:cli` runs only the CLI for a fast loop.
    projects: [
      {
        extends: true,
        test: {
          name: "cli",
          include: ["src/**/*.test.ts"],
          setupFiles: ["./src/tests/setup.ts"],
        },
      },
      // Git hook and release tooling in temporary repositories; slower.
      { extends: true, test: { name: "tooling", include: ["scripts/**/*.test.mjs"] } },
    ],
  },
});
