import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  createTempDirectory,
  installPackage,
  packProject,
  projectRoot,
  publicInstallEnv,
} from "./lib/package.mjs";

const { version } = JSON.parse(readFileSync(path.join(projectRoot, "package.json"), "utf8"));
const directory = createTempDirectory("t3core-cli-package-");

try {
  const archive = process.argv[2] ? path.resolve(process.argv[2]) : packProject(directory);
  const consumer = path.join(directory, "consumer");
  installPackage(consumer, archive);

  const installed = readdirSync(path.join(consumer, "node_modules")).filter(
    (name) => !name.startsWith("."),
  );
  assert.deepEqual(
    installed,
    ["t3core-cli"],
    "The package must bundle its runtime packages; keep them in devDependencies",
  );
  assert.ok(
    existsSync(path.join(consumer, "node_modules", "t3core-cli", "dist", "THIRD_PARTY_LICENSES.txt")),
    "The package must include the notices of the bundled packages",
  );

  const executable = path.join(consumer, "node_modules", ".bin", "t3core-cli");
  assert.match(
    readFileSync(executable, "utf8"),
    /^#!\/usr\/bin\/env node\r?\n/,
    "The installed command must have a Node.js shebang",
  );

  const profile = path.join(directory, "profile");
  mkdirSync(profile);
  const options = {
    cwd: consumer,
    encoding: "utf8",
    env: { ...publicInstallEnv, HOME: profile, XDG_CONFIG_HOME: profile },
    stdio: ["ignore", "pipe", "inherit"],
    timeout: 10_000,
  };
  const help = execFileSync(executable, ["--help"], options);
  assert.match(help, /\bUsage\b.*\bt3core-cli\b/s, "The installed command must print usage");
  assert.match(help, /--screen\b/, "Help must list the screen flag");
  assert.equal(execFileSync(executable, ["--version"], options).trim(), version);
  console.log(`Package OK: t3core-cli ${version} (no runtime packages, notices, --help, --version)`);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
