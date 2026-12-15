import type { SettingsState } from "@/features/Settings/constants/settingsOptions";

import path from "node:path";

import {
  DEFAULT_SETTINGS,
  SETTINGS_KEYS,
} from "@/features/Settings/constants/settingsOptions";
import {
  currentEnvironment,
  getConfigFolder,
  readJsonFile,
  type StorageEnvironment,
  writeJsonFile,
} from "@/services/storage/jsonFile";

export type SettingsRepository = {
  load: () => SettingsState;
  save: (settings: SettingsState) => void;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The saved object, or an empty one when the file is missing or unreadable. */
const readFile = (file: string): Record<string, unknown> => {
  const contents = readJsonFile(file);
  return contents.status === "parsed" && isRecord(contents.data)
    ? contents.data
    : {};
};

/**
 * Reads and writes the settings file. Missing, invalid or non-boolean values
 * fall back to their defaults; saving keeps keys this version does not know.
 */
export const createSettingsRepository = (
  environment: StorageEnvironment = currentEnvironment(),
): SettingsRepository => {
  const file = path.join(getConfigFolder(environment), "config.json");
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
      writeJsonFile(file, { ...readFile(file), ...settings });
    },
  };
};
