import { describe, expect, it } from "vitest";

import { parseGameRouteState } from "@/navigation/routeState";

describe("parseGameRouteState", () => {
  it.each(["pvp", "ai"] as const)("accepts the %s mode", (mode) => {
    expect(parseGameRouteState({ mode })).toEqual({ mode });
  });

  it.each([
    ["missing state", null],
    ["state without a mode", {}],
    ["an unknown mode", { mode: "aivsai" }],
    ["a non-object state", "ai"],
  ])("falls back to PvP for %s", (_, state) => {
    expect(parseGameRouteState(state)).toEqual({ mode: "pvp" });
  });
});
