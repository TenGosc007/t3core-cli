import { describe, expect, it } from "vitest";

import { getScoreText } from "@/features/Records/utils/getScoreText";
import { MAX_RECORDS } from "@/services/rankings";

import { makeRecord } from "../../helpers/memoryRankings";

const WIN = { outcome: "win", verified: true } as const;
const fullTable = Array.from({ length: MAX_RECORDS }, (_, i) => makeRecord(1000 - i * 50));

describe("getScoreText", () => {
  it("explains why a loss or a draw has no score", () => {
    const loss = { outcome: "loss", verified: true } as const;
    expect(getScoreText({ summary: loss, score: null, position: null, table: [] })).toBe(
      "No score: only wins count",
    );
  });

  it("explains why a game outside the ranked rules has no score", () => {
    const unverified = { outcome: "win", verified: false } as const;
    expect(getScoreText({ summary: unverified, score: null, position: null, table: [] })).toBe(
      "No score: not played by the ranked rules",
    );
  });

  it("celebrates the first place", () => {
    expect(getScoreText({ summary: WIN, score: 437, position: 1, table: [] })).toBe(
      "437 · New record! 🏆",
    );
  });

  it("shows another place in the top 10", () => {
    expect(getScoreText({ summary: WIN, score: 437, position: 3, table: [] })).toBe(
      "437 · #3 in the top 10",
    );
  });

  it("shows the 10th score a result did not beat", () => {
    expect(getScoreText({ summary: WIN, score: 437, position: null, table: fullTable })).toBe(
      "437 · not in the top 10 (10th: 550)",
    );
  });

  it("says when a result only equals the 10th place", () => {
    expect(getScoreText({ summary: WIN, score: 550, position: null, table: fullTable })).toBe(
      "550 · equals the 10th place, not enough",
    );
  });
});
