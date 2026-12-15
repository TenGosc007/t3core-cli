// Measurements of an installed t3core-cli package, shared by the size check
// and the release comparison, so both report the same numbers.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

import { publicInstallEnv } from "./package.mjs";

/** Formats a metric for people: bytes as kB (1000 bytes), times in ms. */
export function formatValue(value, unit) {
  if (unit === "ms") return `${value.toFixed(0)} ms`;
  return value < 1000 ? `${value} B` : `${(value / 1000).toFixed(1)} kB`;
}

/** Renders a Markdown table from a header row and body rows. */
export function markdownTable(header, rows) {
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n");
}

/** Appends Markdown to the GitHub Actions job summary when there is one. */
export function writeJobSummary(markdown) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n\n`);
}

/** Total size of the files of a directory tree. */
function directorySize(directory) {
  let total = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    total += entry.isDirectory() ? directorySize(full) : statSync(full).size;
  }
  return total;
}

/**
 * Sizes of the installed JavaScript files. Chunk names carry a content hash,
 * so the files are summed rather than measured one by one.
 */
function javascriptSize(installedRoot) {
  const totals = { raw: 0, gzip: 0, brotli: 0 };
  const dist = path.join(installedRoot, "dist");
  for (const filename of readdirSync(dist).filter((name) => name.endsWith(".js"))) {
    const buffer = readFileSync(path.join(dist, filename));
    totals.raw += buffer.length;
    totals.gzip += gzipSync(buffer, { level: 9 }).length;
    totals.brotli += brotliCompressSync(buffer, {
      params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
    }).length;
  }
  return totals;
}

/**
 * What `npx t3core-cli` downloads and installs. Returns metrics with a stable
 * `id`, a readable `label`, a `value` and its `unit`; ids key the limits.
 */
export function measureSize({ archive, installedRoot }) {
  const javascript = javascriptSize(installedRoot);
  return [
    { id: "archive", label: "npm archive", value: statSync(archive).size, unit: "bytes" },
    { id: "unpacked", label: "Installed files", value: directorySize(installedRoot), unit: "bytes" },
    { id: "js", label: "dist/*.js", value: javascript.raw, unit: "bytes" },
    { id: "js:gzip", label: "dist/*.js (gzip)", value: javascript.gzip, unit: "bytes" },
    { id: "js:brotli", label: "dist/*.js (brotli)", value: javascript.brotli, unit: "bytes" },
  ];
}

/**
 * Prepares to time the command installed in `consumer`: it runs with a
 * temporary home folder, so it never reads or writes the user's settings.
 * The returned function times one run of `t3core-cli <args>` in ms.
 */
export function createCommandTimer(consumer, homeDirectory) {
  mkdirSync(homeDirectory, { recursive: true });
  const executable = path.join(consumer, "node_modules", ".bin", "t3core-cli");
  const options = {
    cwd: consumer,
    env: { ...publicInstallEnv, HOME: homeDirectory, XDG_CONFIG_HOME: homeDirectory },
    stdio: "ignore",
    timeout: 10_000,
  };
  return (args) => {
    const start = performance.now();
    execFileSync(executable, args, options);
    return performance.now() - start;
  };
}

/** The value at `fraction` (0–1) of the sorted samples, e.g. 0.5 for the median. */
export function percentile(samples, fraction) {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))];
}
