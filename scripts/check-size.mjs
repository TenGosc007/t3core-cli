// Measures the packed command as `npx t3core-cli` downloads and loads it, and
// fails when a metric exceeds its limit in scripts/package-limits.json.
// `--update` rewrites the limits from the measured values plus a margin;
// commit that change with the reason for the growth.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  createCommandTimer,
  formatValue,
  markdownTable,
  measureSize,
  percentile,
  writeJobSummary,
} from "./lib/package-metrics.mjs";
import { createTempDirectory, installPackage, packProject, projectRoot } from "./lib/package.mjs";

const limitsFile = path.join(projectRoot, "scripts/package-limits.json");
// Limits allow 5% growth before a deliberate update.
const MARGIN = 1.05;
// Reported without a limit: raw JavaScript follows from its compressed sizes,
// and time depends on the machine.
const UNLIMITED = new Set(["js", "startup"]);
const STARTUP_RUNS = 5;

const update = process.argv.includes("--update");
const directory = createTempDirectory("t3core-cli-size-");

try {
  const archive = packProject(directory);
  const consumer = path.join(directory, "consumer");
  const installedRoot = installPackage(consumer, archive);
  const time = createCommandTimer(consumer, path.join(directory, "home"));
  time(["--version"]); // Warm the file system cache.
  const startup = percentile(Array.from({ length: STARTUP_RUNS }, () => time(["--version"])), 0.5);
  const metrics = [
    ...measureSize({ archive, installedRoot }),
    { id: "startup", label: `t3core-cli --version (median of ${STARTUP_RUNS})`, value: startup, unit: "ms" },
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
  writeJobSummary(`### Package size\n\n${table}`);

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
