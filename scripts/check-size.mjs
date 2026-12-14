// Measures the packed command as `npx t3core-cli` downloads and loads it, and
// fails when a metric exceeds its limit in scripts/package-limits.json.
// `--update` rewrites the limits from the measured values plus a margin;
// commit that change with the reason for the growth.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

import { createTempDirectory, installPackage, packProject, projectRoot, publicInstallEnv } from "./lib/package.mjs";

const limitsFile = path.join(projectRoot, "scripts/package-limits.json");
// Limits allow 5% growth before a deliberate update.
const MARGIN = 1.05;
// Reported without a limit: raw JavaScript follows from its compressed sizes,
// and time depends on the machine.
const UNLIMITED = new Set(["js", "startup"]);
const STARTUP_RUNS = 5;

function formatValue(value, unit) {
  if (unit === "ms") return `${value.toFixed(0)} ms`;
  return value < 1000 ? `${value} B` : `${(value / 1000).toFixed(1)} kB`;
}

function markdownTable(header, rows) {
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n");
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

/** Median time of `t3core-cli --version`, which loads the whole bundle. */
function startupTime(consumer, profile) {
  const executable = path.join(consumer, "node_modules", ".bin", "t3core-cli");
  const options = {
    cwd: consumer,
    env: { ...publicInstallEnv, HOME: profile, XDG_CONFIG_HOME: profile },
    stdio: "ignore",
    timeout: 10_000,
  };
  execFileSync(executable, ["--version"], options); // Warm the file system cache.
  const times = [];
  for (let run = 0; run < STARTUP_RUNS; run += 1) {
    const start = performance.now();
    execFileSync(executable, ["--version"], options);
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)];
}

const update = process.argv.includes("--update");
const directory = createTempDirectory("t3core-cli-size-");

try {
  const archive = packProject(directory);
  const consumer = path.join(directory, "consumer");
  const installedRoot = installPackage(consumer, archive);
  const profile = path.join(directory, "profile");
  mkdirSync(profile);
  const javascript = javascriptSize(installedRoot);
  const metrics = [
    { id: "archive", label: "npm archive", value: statSync(archive).size, unit: "bytes" },
    { id: "unpacked", label: "Installed files", value: directorySize(installedRoot), unit: "bytes" },
    { id: "js", label: "dist/*.js", value: javascript.raw, unit: "bytes" },
    { id: "js:gzip", label: "dist/*.js (gzip)", value: javascript.gzip, unit: "bytes" },
    { id: "js:brotli", label: "dist/*.js (brotli)", value: javascript.brotli, unit: "bytes" },
    { id: "startup", label: `t3core-cli --version (median of ${STARTUP_RUNS})`, value: startupTime(consumer, profile), unit: "ms" },
  ];

  const config = JSON.parse(readFileSync(limitsFile, "utf8"));
  const failures = [];
  const rows = metrics.map(({ id, label, value, unit }) => {
    const limit = config.limits[id];
    if (limit === undefined) return [label, formatValue(value, unit), "—", ""];
    if (value > limit) failures.push(`${label}: ${formatValue(value, unit)} exceeds ${formatValue(limit, unit)}`);
    return [label, formatValue(value, unit), formatValue(limit, unit), value <= limit ? "ok" : "over limit"];
  });
  const table = markdownTable(["Metric", "Value", "Limit", "Status"], rows);
  console.log(`\n${table}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Package size\n\n${table}\n\n`);
  }

  if (update) {
    const limits = {};
    for (const { id, value } of metrics) {
      if (!UNLIMITED.has(id)) limits[id] = Math.ceil((value * MARGIN) / 10) * 10;
    }
    writeFileSync(limitsFile, `${JSON.stringify({ ...config, limits }, null, 2)}\n`);
    console.log(`\nUpdated ${path.relative(projectRoot, limitsFile)}`);
  } else if (failures.length > 0) {
    console.error(`\n${failures.join("\n")}`);
    console.error("If the growth is intended, run `yarn size:check --update` and explain it in the pull request.");
    process.exitCode = 1;
  } else {
    console.log("\nPackage size OK: every metric is within its limit");
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
