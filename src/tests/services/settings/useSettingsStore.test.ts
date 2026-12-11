import type { SettingsRepository } from "@/services/settings/SettingsRepository";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SETTINGS,
  type SettingsState,
} from "@/features/Settings/constants/settingsOptions";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

// The store creates its repository when the module loads; replace it with an
// in-memory one so tests never touch the user's settings file.
const repo = vi.hoisted(() => {
  let saved: SettingsState | undefined;
  return {
    setSaved: (state: SettingsState | undefined) => {
      saved = state;
    },
    load: vi.fn(() => ({ ...(saved ?? { beep: true, arrowNav: true, showHistory: false }) })),
    save: vi.fn((state: SettingsState) => {
      saved = { ...state };
    }),
    clear: vi.fn(() => {
      saved = undefined;
    }),
  };
});

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: (): SettingsRepository => repo,
}));

describe("useSettingsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repo.setSaved(undefined);
    useSettingsStore.setState(DEFAULT_SETTINGS);
  });

  it("initializes with DEFAULT_SETTINGS", () => {
    expect(useSettingsStore.getState()).toMatchObject(DEFAULT_SETTINGS);
  });

  it.each(["beep", "arrowNav", "showHistory"] as const)("toggle flips %s", (key) => {
    useSettingsStore.getState().toggle(key);
    expect(useSettingsStore.getState()[key]).toBe(!DEFAULT_SETTINGS[key]);
  });

  it("toggle persists to repository", () => {
    useSettingsStore.getState().toggle("showHistory");
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ showHistory: true }),
    );
  });

  it("reset restores DEFAULT_SETTINGS and persists", () => {
    useSettingsStore.getState().toggle("beep");
    useSettingsStore.getState().toggle("showHistory");
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState()).toMatchObject(DEFAULT_SETTINGS);
    expect(repo.save).toHaveBeenLastCalledWith(DEFAULT_SETTINGS);
  });

  it("load reads from repository", () => {
    repo.setSaved({ beep: false, arrowNav: false, showHistory: true });
    useSettingsStore.getState().load();
    expect(useSettingsStore.getState()).toMatchObject({
      beep: false,
      arrowNav: false,
      showHistory: true,
    });
  });
});
