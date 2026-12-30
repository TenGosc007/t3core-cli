// Runs the built command on the minimum Node.js version declared in
// engines.node. The development tools need the version from .nvmrc, so this
// check runs only dist, which bundles every runtime package. Run `yarn build`
// first. `--help` and `--version` load everything except the MQTT client, which
// an online game on a local broker loads. A bundled package that needs a newer
// Node.js fails here, not on a player's machine.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { checkOnlineRoom } from "./lib/online-room.mjs";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const { engines, version } = JSON.parse(readFileSync(path.join(projectRoot, "package.json"), "utf8"));
const minimum = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(engines.node);
assert(minimum, `engines.node must have the form >=MAJOR.MINOR.PATCH, got ${engines.node}`);

const [major, minor, patch] = process.versions.node.split(".").map(Number);
const required = minimum.slice(1).map(Number);
const running = [major, minor, patch];
const below = running.findIndex((part, index) => part !== required[index]);
assert(below === -1 || running[below] > required[below], `Node.js ${process.version} is below engines.node ${engines.node}`);

// A temporary home folder keeps the user's settings out of the check.
const home = mkdtempSync(path.join(tmpdir(), "t3core-cli-min-node-"));
const cli = path.join(projectRoot, "dist/index.js");
const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: home };
try {
  const run = (args) => execFileSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "inherit"],
    timeout: 10_000,
  });
  assert.equal(run(["--version"]).trim(), version);
  assert.match(run(["--help"]), /\bUsage\b.*--screen\b/s, "The command must print its usage");
  await checkOnlineRoom(cli, env);
  console.log(`Minimum Node.js OK: t3core-cli ${version} runs on Node.js ${process.version} (engines.node ${engines.node})`);
} finally {
  rmSync(home, { recursive: true, force: true });
}
