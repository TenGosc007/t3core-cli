import type { RankedSummary } from "@/features/Game/engine/types";

import { describe, expect, it } from "vitest";

import { getRankedScore } from "@/features/Records/utils/score";

const win = (overrides: Partial<RankedSummary> = {}): RankedSummary => ({
  outcome: "win",
  variant: "five-in-row-7x7",
  level: "master",
  category: "five-in-row-7x7/master-v1",
  winLength: 5,
  humanMoves: 9,
  aiMoves: 8,
  playerTimeMs: 54_000,
  aiTimeMs: 27_000,
  gameTimeMs: 81_000,
  occupiedCells: 17,
  totalCells: 49,
  verified: true,
  ...overrides,
});

describe("getRankedScore", () => {
  it("scores 9 moves in 54 s on 7×7 as in the plan", () => {
    expect(getRankedScore(win())).toBe(437);
  });

  it("gives close to 1000 for the shortest, very fast win", () => {
    expect(getRankedScore(win({ humanMoves: 5, playerTimeMs: 50 }))).toBe(999);
    expect(getRankedScore(win({ humanMoves: 5, playerTimeMs: 0 }))).toBe(1000);
  });

  it("keeps at least half of the move points, however slow the game", () => {
    const slow = getRankedScore(win({ humanMoves: 5, playerTimeMs: 5 * 3_600_000 }));
    expect(slow).toBeGreaterThanOrEqual(500);
    expect(slow).toBeLessThan(505);
  });

  it("measures time against each board's reference", () => {
    // An average move of exactly the reference time keeps 75 % of the points.
    expect(getRankedScore(win({ variant: "four-in-row-5x5", winLength: 4, humanMoves: 4, playerTimeMs: 20_000 }))).toBe(750);
    expect(getRankedScore(win({ variant: "gomoku-15x15", humanMoves: 5, playerTimeMs: 50_000 }))).toBe(750);
  });

  it.each([
    ["a loss", { outcome: "loss" as const }],
    ["a draw", { outcome: "draw" as const }],
    ["a game not played by the ranked rules", { verified: false }],
  ])("gives no score for %s", (_, overrides) => {
    expect(getRankedScore(win(overrides))).toBeNull();
  });
});
