import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const { version } = JSON.parse(readFileSync(path.join(projectRoot, "package.json"), "utf8"));
const directory = realpathSync(mkdtempSync(path.join(tmpdir(), "t3core-cli-package-")));

function pack() {
  execFileSync("npm", ["pack", "--loglevel=error", "--pack-destination", directory], {
    cwd: projectRoot,
    stdio: "inherit",
    timeout: 120_000,
  });
  const archives = readdirSync(directory).filter((filename) => filename.endsWith(".tgz"));
  assert.equal(archives.length, 1, "npm pack must create one archive");
  return path.join(directory, archives[0]);
}

try {
  const archive = process.argv[2] ? path.resolve(process.argv[2]) : pack();
  const consumer = path.join(directory, "consumer");
  mkdirSync(consumer);
  writeFileSync(path.join(consumer, "package.json"), JSON.stringify({ private: true }));
  const userConfig = path.join(consumer, ".npmrc");
  writeFileSync(userConfig, "");
  // Publish jobs may use a different registry configuration and share this process's environment.
  const publicInstallEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(?:npm_config_|node_auth_token$|npm_token$)/i.test(key)),
  );
  execFileSync("npm", [
    "install", "--engine-strict", "--no-package-lock", "--no-audit", "--no-fund",
    "--userconfig", userConfig, "--registry", "https://registry.npmjs.org/",
    "--loglevel=error", archive,
  ], {
    cwd: consumer,
    env: publicInstallEnv,
    stdio: "inherit",
    timeout: 120_000,
  });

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
