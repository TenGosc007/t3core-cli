import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["index.ts"],
  format: ["esm"],
  target: "node22",
  clean: true,
  dts: false,
  minify: true,
  // Keeps the app in a separate chunk so index.ts can set NODE_ENV first.
  splitting: true,
  sourcemap: false,
  treeshake: true,
  loader: { ".tsx": "tsx" },
  external: ["conf"],
});
