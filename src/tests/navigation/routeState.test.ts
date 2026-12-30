import { describe, expect, it } from "vitest";

import {
  parseBoardRouteState,
  parseDifficultyRouteState,
  parseFirstPlayerRouteState,
  parseGameRouteState,
  parseLevelRouteState,
} from "@/navigation/routeState";

const CLASSIC = "classic-3x3";

describe("parseGameRouteState", () => {
  it.each([
    ["PvP", { mode: "pvp", variant: CLASSIC }],
    ["PvP on 7x7", { mode: "pvp", variant: "five-in-row-7x7" }],
    [
      "AI",
      { mode: "ai", variant: CLASSIC, difficulty: "hard", humanSymbol: "X" },
    ],
    [
      "AI vs AI",
      { mode: "aivsai", variant: "four-in-row-5x5", difficulty: "easy" },
    ],
  ])("accepts a complete %s setup", (_, state) => {
    expect(parseGameRouteState(state)).toEqual(state);
  });

  it.each([
    ["missing state", null],
    ["state without a mode", {}],
    ["an unknown mode", { mode: "unknown", variant: CLASSIC }],
    ["a non-object state", "ai"],
    ["PvP without a variant", { mode: "pvp" }],
    ["an unknown variant", { mode: "pvp", variant: "nine-in-row-15x15" }],
    ["AI without a symbol", { mode: "ai", variant: CLASSIC, difficulty: "hard" }],
    [
      "AI without a difficulty",
      { mode: "ai", variant: CLASSIC, humanSymbol: "O" },
    ],
    [
      "an unknown symbol",
      { mode: "ai", variant: CLASSIC, difficulty: "hard", humanSymbol: "Z" },
    ],
    [
      "a level the CLI does not offer",
      { mode: "aivsai", variant: CLASSIC, difficulty: "expert" },
    ],
  ])("falls back to PvP on the classic board for %s", (_, state) => {
    expect(parseGameRouteState(state)).toEqual({
      mode: "pvp",
      variant: CLASSIC,
    });
  });
});

describe("parseBoardRouteState", () => {
  it.each(["pvp", "ai", "aivsai", "ranked"] as const)("accepts the %s mode", (mode) => {
    expect(parseBoardRouteState({ mode })).toEqual({ mode });
  });

  it.each([null, { mode: "unknown" }])(
    "falls back to the AI mode for %j",
    (state) => {
      expect(parseBoardRouteState(state)).toEqual({ mode: "ai" });
    },
  );
});

describe("parseDifficultyRouteState", () => {
  it.each(["ai", "aivsai"] as const)("accepts the %s mode", (mode) => {
    const state = { mode, variant: "four-in-row-5x5" };
    expect(parseDifficultyRouteState(state)).toEqual(state);
  });

  it.each([null, { mode: "pvp", variant: CLASSIC }, { mode: "ai" }])(
    "falls back to the AI mode on the classic board for %j",
    (state) => {
      expect(parseDifficultyRouteState(state)).toEqual({
        mode: "ai",
        variant: CLASSIC,
      });
    },
  );
});

describe("parseFirstPlayerRouteState", () => {
  it("accepts the AI mode with a board and a difficulty", () => {
    const state = { mode: "ai", variant: "five-in-row-7x7", difficulty: "easy" };
    expect(parseFirstPlayerRouteState(state)).toEqual(state);
  });

  it.each([
    null,
    { mode: "aivsai", variant: CLASSIC, difficulty: "easy" },
    { mode: "ai", variant: CLASSIC },
    { mode: "ai", difficulty: "easy" },
  ])("falls back to a normal AI on the classic board for %j", (state) => {
    expect(parseFirstPlayerRouteState(state)).toEqual({
      mode: "ai",
      variant: CLASSIC,
      difficulty: "normal",
    });
  });
});

describe("parseLevelRouteState", () => {
  it("accepts Ranked with a ranked board", () => {
    const state = { mode: "ranked", variant: "gomoku-15x15" };
    expect(parseLevelRouteState(state)).toEqual(state);
  });

  it.each([
    undefined,
    { mode: "ranked", variant: "classic-3x3" },
    { mode: "ai", variant: "five-in-row-7x7" },
  ])("falls back to Ranked on 7×7 for %j", (state) => {
    expect(parseLevelRouteState(state)).toEqual({
      mode: "ranked",
      variant: "five-in-row-7x7",
    });
  });
});

describe("parseGameRouteState in Ranked", () => {
  it("accepts a ranked board and level", () => {
    const state = { mode: "ranked", variant: "four-in-row-5x5", level: "master" };
    expect(parseGameRouteState(state)).toEqual(state);
  });

  it.each([
    { mode: "ranked", variant: "classic-3x3", level: "master" },
    { mode: "ranked", variant: "four-in-row-5x5", level: "expert" },
  ])("rejects %j", (state) => {
    expect(parseGameRouteState(state)).toEqual({
      mode: "pvp",
      variant: "classic-3x3",
    });
  });

  it("drops a seed, so ranked AI moves are never reproducible", () => {
    expect(
      parseGameRouteState({
        mode: "ranked",
        variant: "four-in-row-5x5",
        level: "master",
        seed: 1,
      }),
    ).toEqual({ mode: "ranked", variant: "four-in-row-5x5", level: "master" });
  });
});
