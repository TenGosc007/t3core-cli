import { describe, expect, it } from "vitest";

import {
  DEFAULT_DIFFICULTY_INDEX,
  DIFFICULTY_OPTIONS,
} from "@/features/Difficulty";
import { FIRST_PLAYER_OPTIONS, resolveHumanSymbol } from "@/features/FirstPlayer";
import { GAME_MODE_OPTIONS } from "@/features/GameMode";

describe("GAME_MODE_OPTIONS", () => {
  it("offers PvP, AI and AI vs AI", () => {
    expect(GAME_MODE_OPTIONS.map((option) => option.mode)).toEqual([
      "pvp",
      "ai",
      "aivsai",
    ]);
  });
});

describe("DIFFICULTY_OPTIONS", () => {
  it("lists easy, normal and hard, easiest first", () => {
    expect(DIFFICULTY_OPTIONS.map((option) => option.label)).toEqual([
      "Easy",
      "Normal",
      "Hard",
    ]);
  });

  it("preselects normal", () => {
    expect(DIFFICULTY_OPTIONS[DEFAULT_DIFFICULTY_INDEX].difficulty).toBe(
      "normal",
    );
  });
});

describe("FIRST_PLAYER_OPTIONS", () => {
  it("offers the user, the AI and a coin toss", () => {
    expect(FIRST_PLAYER_OPTIONS.map((option) => option.firstPlayer)).toEqual([
      "human",
      "ai",
      "random",
    ]);
  });
});

describe("resolveHumanSymbol", () => {
  it("gives the user O when the user starts", () => {
    expect(resolveHumanSymbol("human")).toBe("O");
  });

  it("gives the user X when the AI starts", () => {
    expect(resolveHumanSymbol("ai")).toBe("X");
  });

  it.each([
    [0, "O"],
    [0.49, "O"],
    [0.5, "X"],
    [0.99, "X"],
  ] as const)("tosses a coin: %f gives %s", (value, symbol) => {
    expect(resolveHumanSymbol("random", () => value)).toBe(symbol);
  });
});
