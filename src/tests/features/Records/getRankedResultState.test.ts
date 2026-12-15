import type { RankedSummary } from "@/features/Game/engine/types";

import { describe, expect, it } from "vitest";

import { getRankedResultState } from "@/features/Records/utils/getRankedResultState";

import { makeRecord } from "../../helpers/memoryRankings";

const summary: RankedSummary = {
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
};
const table = [makeRecord(900), makeRecord(500)];

describe("getRankedResultState", () => {
  it("holds a top-10 win from the end of the game until it is named", () => {
    const before = getRankedResultState({ summary, score: 600, table, resolution: null, isSummaryShown: false });
    expect(before).toMatchObject({ position: 2, isHoldingLeave: true, isPromptOpen: false, playAgainKey: null });

    const shown = getRankedResultState({ summary, score: 600, table, resolution: null, isSummaryShown: true });
    expect(shown).toMatchObject({ isPromptOpen: true, playAgainKey: null });
  });

  it("starts the play-again lock again once the record is saved, and keeps its place", () => {
    const resolution = { summary, saved: true, position: 2 };
    const saved = getRankedResultState({
      summary,
      score: 600,
      table: [makeRecord(900), makeRecord(600), makeRecord(500)],
      resolution,
      isSummaryShown: true,
    });
    expect(saved).toEqual({
      position: 2,
      savedPosition: 2,
      isPromptOpen: false,
      isHoldingLeave: false,
      playAgainKey: resolution,
    });
  });

  it("ignores the answer given for an earlier game", () => {
    const earlier = { summary: { ...summary }, saved: false, position: null };
    const state = getRankedResultState({ summary, score: 600, table, resolution: earlier, isSummaryShown: true });
    expect(state.isPromptOpen).toBe(true);
  });

  it("lets a result without a score leave and play again after the summary", () => {
    const state = getRankedResultState({ summary, score: null, table, resolution: null, isSummaryShown: true });
    expect(state).toMatchObject({ position: null, isHoldingLeave: false, playAgainKey: summary });
  });
});
