import type { SettingsState } from "@/features/Settings/constants/settingsOptions";

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  DEFAULT_SETTINGS,
  SETTINGS_KEYS,
} from "@/features/Settings/constants/settingsOptions";
import packageJson from "package.json";

export type SettingsRepository = {
  load: () => SettingsState;
  save: (settings: SettingsState) => void;
};

/** What decides where the settings file is. */
type SettingsEnvironment = {
  platform: NodeJS.Platform;
  env: NodeJS.ProcessEnv;
  homedir: string;
};

const currentEnvironment = (): SettingsEnvironment => ({
  platform: process.platform,
  env: process.env,
  homedir: os.homedir(),
});

/**
 * The configuration folder that earlier versions used through `conf` and
 * `env-paths`, so saved settings survive upgrades; docs/command-line-options.md
 * lists it for each system.
 */
const getSettingsFile = ({ platform, env, homedir }: SettingsEnvironment) => {
  const folder = `${packageJson.name}-nodejs`;
  if (platform === "darwin") {
    return path.join(homedir, "Library", "Preferences", folder, "config.json");
  }
  if (platform === "win32") {
    const appData = env.APPDATA || path.join(homedir, "AppData", "Roaming");
    return path.join(appData, folder, "Config", "config.json");
  }
  const configHome = env.XDG_CONFIG_HOME || path.join(homedir, ".config");
  return path.join(configHome, folder, "config.json");
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The saved object, or an empty one when the file is missing or unreadable. */
const readFile = (file: string): Record<string, unknown> => {
  try {
    const data: unknown = JSON.parse(readFileSync(file, "utf8"));
    return isRecord(data) ? data : {};
  } catch {
    return {};
  }
};

/** Replaces the file in one step, so an interrupted write never leaves half a file. */
const writeFile = (file: string, data: Record<string, unknown>) => {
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

/**
 * Reads and writes the settings file. Missing, invalid or non-boolean values
 * fall back to their defaults; saving keeps keys this version does not know.
 */
export const createSettingsRepository = (
  environment: SettingsEnvironment = currentEnvironment(),
): SettingsRepository => {
  const file = getSettingsFile(environment);
  const keys = Object.values(SETTINGS_KEYS);

  return {
    load: () => {
      const saved = readFile(file);
      const settings = { ...DEFAULT_SETTINGS };
      for (const key of keys) {
        const value = saved[key];
        if (typeof value === "boolean") settings[key] = value;
      }
      return settings;
    },
    save: (settings) => {
      writeFile(file, { ...readFile(file), ...settings });
    },
  };
};
