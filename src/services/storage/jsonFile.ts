import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

import packageJson from "package.json";

/** What decides where the saved files are. */
export type StorageEnvironment = {
  platform: NodeJS.Platform;
  env: NodeJS.ProcessEnv;
  homedir: string;
};

export const currentEnvironment = (): StorageEnvironment => ({
  platform: process.platform,
  env: process.env,
  homedir: os.homedir(),
});

/**
 * The configuration folder that earlier versions used through `conf` and
 * `env-paths`, so saved files survive upgrades; docs/command-line-options.md
 * lists it for each system.
 */
export const getConfigFolder = ({
  platform,
  env,
  homedir,
}: StorageEnvironment): string => {
  const folder = `${packageJson.name}-nodejs`;
  if (platform === "darwin") {
    return path.join(homedir, "Library", "Preferences", folder);
  }
  if (platform === "win32") {
    const appData = env.APPDATA || path.join(homedir, "AppData", "Roaming");
    return path.join(appData, folder, "Config");
  }
  const configHome = env.XDG_CONFIG_HOME || path.join(homedir, ".config");
  return path.join(configHome, folder);
};

/** A saved JSON file: missing, parsed, or present but not valid JSON. */
export type JsonFileContents =
  | { status: "missing" }
  | { status: "parsed"; data: unknown }
  | { status: "unreadable" };

export const readJsonFile = (file: string): JsonFileContents => {
  if (!existsSync(file)) return { status: "missing" };
  try {
    return { status: "parsed", data: JSON.parse(readFileSync(file, "utf8")) };
  } catch {
    return { status: "unreadable" };
  }
};

/** Replaces the file in one step, so an interrupted write never leaves half a file. */
export const writeJsonFile = (file: string, data: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true });
  const contents = `${JSON.stringify(data, null, "\t")}\n`;
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, contents);
  try {
    renameSync(temporary, file);
  } catch {
    // Some Windows setups refuse the rename; fall back to a direct write.
    rmSync(temporary, { force: true });
    writeFileSync(file, contents);
  }
};

/** Keeps a copy of a file that is about to be replaced, as `<file>.bak`. */
export const backUpFile = (file: string) => {
  copyFileSync(file, `${file}.bak`);
};
