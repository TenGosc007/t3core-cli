// Packs the working tree and installs the archive into a temporary project,
// so the package checks see exactly what `npx t3core-cli` downloads.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

export const projectRoot = fileURLToPath(new URL("../../", import.meta.url));

/**
 * The environment without npm registry settings and tokens: publish jobs may
 * use a different registry configuration and share this process's environment.
 */
export const publicInstallEnv = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^(?:npm_config_|node_auth_token$|npm_token$)/i.test(key)),
);

/** Creates an empty temporary directory with a resolved path. */
export function createTempDirectory(prefix) {
  return realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));
}

/**
 * Packs the working tree into `destination`. Lifecycle scripts stay enabled:
 * prepack builds dist. Returns the absolute path of the archive.
 */
export function packProject(destination) {
  mkdirSync(destination, { recursive: true });
  execFileSync("npm", ["pack", "--loglevel=error", "--pack-destination", destination], {
    cwd: projectRoot,
    stdio: "inherit",
    timeout: 120_000,
  });
  const archives = readdirSync(destination).filter((filename) => filename.endsWith(".tgz"));
  assert.equal(archives.length, 1, "npm pack must create one archive");
  return path.join(destination, archives[0]);
}

/**
 * Installs `archive` into a new project in `consumer` from the public
 * registry, enforcing `engines`. Returns the installed package root.
 */
export function installPackage(consumer, archive) {
  mkdirSync(consumer, { recursive: true });
  writeFileSync(path.join(consumer, "package.json"), JSON.stringify({ private: true }));
  const userConfig = path.join(consumer, ".npmrc");
  writeFileSync(userConfig, "");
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
  return path.join(consumer, "node_modules", "t3core-cli");
}

/**
 * Downloads the archive of a published version, such as `t3core-cli@2.0.1`,
 * from the public registry into `destination`. Returns its absolute path.
 */
export function packPublished(destination, spec) {
  mkdirSync(destination, { recursive: true });
  execFileSync("npm", [
    "pack", spec, "--loglevel=error", "--pack-destination", destination,
    "--registry", "https://registry.npmjs.org/",
  ], {
    cwd: destination,
    env: publicInstallEnv,
    stdio: ["ignore", "ignore", "inherit"],
    timeout: 120_000,
  });
  const archives = readdirSync(destination).filter((filename) => filename.endsWith(".tgz"));
  assert.equal(archives.length, 1, `npm pack ${spec} must download one archive`);
  return path.join(destination, archives[0]);
}
