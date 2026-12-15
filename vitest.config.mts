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
    // `yarn test` runs every project; `yarn test:cli` runs only the CLI for a fast loop.
    projects: [
      {
        extends: true,
        test: {
          name: "cli",
          include: ["src/**/*.test.ts"],
          exclude: ["src/tests/memory/**"],
          setupFiles: ["./src/tests/setup.ts"],
        },
      },
      // Leak checks trigger garbage collection, so they need --expose-gc.
      {
        extends: true,
        test: {
          name: "memory",
          include: ["src/tests/memory/**/*.test.ts"],
          setupFiles: ["./src/tests/setup.ts"],
          execArgv: ["--expose-gc"],
        },
      },
      // Git hook and release tooling in temporary repositories; slower.
      { extends: true, test: { name: "tooling", include: ["scripts/**/*.test.mjs"] } },
    ],
  },
});
