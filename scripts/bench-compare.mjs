// Compares the working tree with a published version, as players get them
// through `npx t3core-cli`: download and install size, and startup time.
// The two packages take turns in every round, so warm-up and background load
// affect both alike. Run it on a quiet machine before a release:
//
//   yarn bench:compare --baseline 2.0.1 [--rounds 5] [--runs 5] [--out report.md]
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import {
  createCommandTimer,
  formatValue,
  markdownTable,
  measureSize,
  percentile,
  writeJobSummary,
} from "./lib/package-metrics.mjs";
import { createTempDirectory, installPackage, packProject, packPublished, projectRoot } from "./lib/package.mjs";

// Timing changes below this share are within the noise of one machine.
const NOISE = 0.1;

const { values: options } = parseArgs({
  options: {
    baseline: { type: "string" },
    rounds: { type: "string", default: "5" },
    runs: { type: "string", default: "5" },
    out: { type: "string" },
  },
});
if (!options.baseline) {
  console.error("Usage: yarn bench:compare --baseline <version> [--rounds 5] [--runs 5] [--out report.md]");
  process.exit(2);
}
const rounds = Number(options.rounds);
const runs = Number(options.runs);
if (!Number.isInteger(rounds) || rounds < 1 || !Number.isInteger(runs) || runs < 1) {
  console.error("--rounds and --runs must be positive integers");
  process.exit(2);
}

// package.json keeps the previous version until `yarn release`, so the
// working tree is named by its commit instead.
const git = (...args) => execFileSync("git", args, { cwd: projectRoot, encoding: "utf8" }).trim();
const workingTree = `working tree (${git("rev-parse", "--short", "HEAD")}${git("status", "--porcelain") ? ", uncommitted changes" : ""})`;
const baselineSpec = `t3core-cli@${options.baseline}`;

/** Packs and installs one package and prepares to time its command. */
function prepare(directory, getArchive) {
  const archive = getArchive(path.join(directory, "archive"));
  const consumer = path.join(directory, "consumer");
  const installedRoot = installPackage(consumer, archive);
  return {
    size: measureSize({ archive, installedRoot }),
    time: createCommandTimer(consumer, path.join(directory, "home")),
  };
}

/** Signed change from `before` to `after`, marked when it is within the noise. */
function formatChange(before, after, unit) {
  if (before === 0) return "—";
  const change = (after - before) / before;
  const text = `${change > 0 ? "+" : ""}${(change * 100).toFixed(1)}%`;
  return unit === "ms" && Math.abs(change) < NOISE ? `${text} (noise)` : text;
}

const COMMANDS = [
  { label: "t3core-cli --version", args: ["--version"] },
  { label: "t3core-cli --help", args: ["--help"] },
];

const directory = createTempDirectory("t3core-cli-compare-");

try {
  const baseline = prepare(path.join(directory, "baseline"), (destination) => packPublished(destination, baselineSpec));
  const current = prepare(path.join(directory, "current"), (destination) => packProject(destination));

  // Each command loads the whole bundle; warm the file system cache first.
  for (const { time } of [baseline, current]) for (const { args } of COMMANDS) time(args);
  const samples = COMMANDS.map(() => ({ baseline: [], current: [] }));
  for (let round = 0; round < rounds; round++) {
    // Alternate which package goes first, so neither always runs warmer.
    const order = round % 2 === 0 ? ["baseline", "current"] : ["current", "baseline"];
    for (const name of order) {
      const { time } = name === "baseline" ? baseline : current;
      COMMANDS.forEach(({ args }, index) => {
        for (let run = 0; run < runs; run++) samples[index][name].push(time(args));
      });
    }
  }

  const header = ["Metric", options.baseline, workingTree, "Change"];
  const sizeRows = baseline.size.map((metric, index) => {
    const after = current.size[index].value;
    return [metric.label, formatValue(metric.value, metric.unit), formatValue(after, metric.unit), formatChange(metric.value, after, metric.unit)];
  });
  const timeRows = COMMANDS.flatMap(({ label }, index) => {
    const { baseline: before, current: after } = samples[index];
    return [0.5, 0.75].map((fraction) => {
      const b = percentile(before, fraction);
      const a = percentile(after, fraction);
      return [`${label} (${fraction === 0.5 ? "median" : "p75"})`, formatValue(b, "ms"), formatValue(a, "ms"), formatChange(b, a, "ms")];
    });
  });

  const cpu = os.cpus()[0]?.model ?? "unknown CPU";
  const report = [
    `## t3core-cli ${workingTree} compared with ${options.baseline}`,
    "",
    `Measured on ${cpu}, ${os.platform()} ${os.release()}, Node.js ${process.version}; ` +
      `${rounds} rounds of ${runs} runs per command and package.`,
    "",
    "### Download and install",
    "",
    markdownTable(header, sizeRows),
    "",
    "### Startup",
    "",
    "Each command loads the whole bundle. Changes under 10% are within the noise of one machine.",
    "",
    markdownTable(header, timeRows),
    "",
  ].join("\n");

  console.log(`\n${report}`);
  writeJobSummary(report);
  if (options.out) {
    writeFileSync(path.resolve(options.out), report);
    console.log(`Wrote ${options.out}`);
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
