import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS } from "@/features/Settings/constants/settingsOptions";
import { createSettingsRepository } from "@/services/settings/SettingsRepository";

// Every test uses its own home folder, never the user's settings file.
let homedir: string;
const linux = () => ({ platform: "linux" as const, env: {}, homedir });
const linuxFile = () =>
  path.join(homedir, ".config", "t3core-cli-nodejs", "config.json");

const writeSaved = (file: string, contents: string) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
};

beforeEach(() => {
  homedir = mkdtempSync(path.join(tmpdir(), "t3core-cli-settings-"));
});

afterEach(() => {
  rmSync(homedir, { recursive: true, force: true });
});

describe("SettingsRepository", () => {
  it("loads the defaults when nothing is saved", () => {
    expect(createSettingsRepository(linux()).load()).toEqual(DEFAULT_SETTINGS);
  });

  it("loads the saved settings", () => {
    writeSaved(linuxFile(), JSON.stringify({ beep: false, arrowNav: false, showHistory: true }));
    expect(createSettingsRepository(linux()).load()).toEqual({
      beep: false,
      arrowNav: false,
      showHistory: true,
    });
  });

  it("saves the settings so a new run loads them", () => {
    createSettingsRepository(linux()).save({ beep: false, arrowNav: true, showHistory: true });

    expect(createSettingsRepository(linux()).load()).toEqual({
      beep: false,
      arrowNav: true,
      showHistory: true,
    });
    expect(readdirSync(path.dirname(linuxFile()))).toEqual(["config.json"]);
  });

  it("keeps keys it does not know when saving", () => {
    writeSaved(linuxFile(), JSON.stringify({ beep: true, theme: "dark" }));
    createSettingsRepository(linux()).save({ beep: false, arrowNav: true, showHistory: false });

    expect(JSON.parse(readFileSync(linuxFile(), "utf8"))).toEqual({
      beep: false,
      arrowNav: true,
      showHistory: false,
      theme: "dark",
    });
  });

  it.each([
    ["invalid JSON", "{ beep: false"],
    ["an array", "[false]"],
    ["null", "null"],
  ])("falls back to the defaults for %s", (_, contents) => {
    writeSaved(linuxFile(), contents);
    expect(createSettingsRepository(linux()).load()).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to the default of each value that is not a boolean", () => {
    writeSaved(linuxFile(), JSON.stringify({ beep: "false", arrowNav: false, showHistory: 1 }));
    expect(createSettingsRepository(linux()).load()).toEqual({
      ...DEFAULT_SETTINGS,
      arrowNav: false,
    });
  });

  // The folders conf used through env-paths, so saved settings survive upgrades.
  it.each([
    ["darwin", {}, ["Library", "Preferences", "t3core-cli-nodejs", "config.json"]],
    ["linux", {}, [".config", "t3core-cli-nodejs", "config.json"]],
    ["linux", { XDG_CONFIG_HOME: "xdg" }, ["xdg", "t3core-cli-nodejs", "config.json"]],
    ["win32", {}, ["AppData", "Roaming", "t3core-cli-nodejs", "Config", "config.json"]],
    ["win32", { APPDATA: "appdata" }, ["appdata", "t3core-cli-nodejs", "Config", "config.json"]],
  ] as const)("stores the file on %s with %j where conf did", (platform, variables, segments) => {
    const env = Object.fromEntries(
      Object.entries(variables).map(([name, folder]) => [name, path.join(homedir, folder)]),
    );
    createSettingsRepository({ platform, env, homedir }).save(DEFAULT_SETTINGS);

    expect(JSON.parse(readFileSync(path.join(homedir, ...segments), "utf8"))).toEqual(
      DEFAULT_SETTINGS,
    );
  });
});
