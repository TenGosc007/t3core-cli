import { describe, expect, it } from "vitest";

import {
  parseDifficultyRouteState,
  parseFirstPlayerRouteState,
  parseGameRouteState,
} from "@/navigation/routeState";

describe("parseGameRouteState", () => {
  it.each([
    ["PvP", { mode: "pvp" }],
    ["AI", { mode: "ai", difficulty: "hard", humanSymbol: "X" }],
    ["AI vs AI", { mode: "aivsai", difficulty: "easy" }],
  ])("accepts a complete %s setup", (_, state) => {
    expect(parseGameRouteState(state)).toEqual(state);
  });

  it.each([
    ["missing state", null],
    ["state without a mode", {}],
    ["an unknown mode", { mode: "online" }],
    ["a non-object state", "ai"],
    ["AI without a symbol", { mode: "ai", difficulty: "hard" }],
    ["AI without a difficulty", { mode: "ai", humanSymbol: "O" }],
    ["an unknown symbol", { mode: "ai", difficulty: "hard", humanSymbol: "Z" }],
    ["a level the CLI does not offer", { mode: "aivsai", difficulty: "expert" }],
  ])("falls back to PvP for %s", (_, state) => {
    expect(parseGameRouteState(state)).toEqual({ mode: "pvp" });
  });
});

describe("parseDifficultyRouteState", () => {
  it.each(["ai", "aivsai"] as const)("accepts the %s mode", (mode) => {
    expect(parseDifficultyRouteState({ mode })).toEqual({ mode });
  });

  it.each([null, { mode: "pvp" }])("falls back to the AI mode for %j", (state) => {
    expect(parseDifficultyRouteState(state)).toEqual({ mode: "ai" });
  });
});

describe("parseFirstPlayerRouteState", () => {
  it("accepts the AI mode with a difficulty", () => {
    const state = { mode: "ai", difficulty: "easy" };
    expect(parseFirstPlayerRouteState(state)).toEqual(state);
  });

  it.each([null, { mode: "aivsai", difficulty: "easy" }, { mode: "ai" }])(
    "falls back to a normal AI for %j",
    (state) => {
      expect(parseFirstPlayerRouteState(state)).toEqual({
        mode: "ai",
        difficulty: "normal",
      });
    },
  );
});
