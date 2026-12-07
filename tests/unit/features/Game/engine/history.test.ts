import type { HistoryEntry } from "@/features/Game/engine/types";

import { describe, expect, it } from "vitest";

import {
  getHistoryEntries,
  getPlayerToMove,
  isRestorablePly,
  recordPosition,
} from "@/features/Game/engine/history";

const board = (...fields: (number | "O" | "X")[]) => Object.freeze(fields);

const timelineOf = (...plies: number[]): HistoryEntry[] =>
  plies.map((ply) => ({ ply, board: board(ply) }));

describe("getPlayerToMove", () => {
  it("alternates starting with O", () => {
    expect([0, 1, 2, 3].map(getPlayerToMove)).toEqual(["O", "X", "O", "X"]);
  });
});

describe("recordPosition", () => {
  it("appends a new position", () => {
    const next = board(1);
    expect(recordPosition(timelineOf(0), 1, next)).toEqual([
      ...timelineOf(0),
      { ply: 1, board: next },
    ]);
  });

  it("drops later positions after an undo", () => {
    const undone = board(1);
    expect(recordPosition(timelineOf(0, 1, 2, 3), 1, undone)).toEqual([
      ...timelineOf(0),
      { ply: 1, board: undone },
    ]);
  });

  it("starts over after a restart", () => {
    const empty = board(0);
    expect(recordPosition(timelineOf(0, 1, 2), 0, empty)).toEqual([
      { ply: 0, board: empty },
    ]);
  });

  it("returns the same timeline when the position is already recorded", () => {
    const timeline = timelineOf(0, 1);
    expect(recordPosition(timeline, 1, timeline[1].board)).toBe(timeline);
  });
});

describe("isRestorablePly", () => {
  it("restores every position in PvP", () => {
    expect([0, 1, 2].every((ply) => isRestorablePly(ply, null))).toBe(true);
  });

  it("restores only the user's turns when playing O", () => {
    expect([0, 1, 2, 3].map((ply) => isRestorablePly(ply, "O"))).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });

  it("restores only the user's turns when playing X", () => {
    expect([0, 1, 2, 3].map((ply) => isRestorablePly(ply, "X"))).toEqual([
      false,
      true,
      false,
      true,
    ]);
  });
});

describe("getHistoryEntries", () => {
  it("keeps every position in PvP", () => {
    const timeline = timelineOf(0, 1, 2);
    expect(getHistoryEntries(timeline, 2, null)).toEqual(timeline);
  });

  it("keeps restorable positions and the current one", () => {
    const entries = getHistoryEntries(timelineOf(0, 1, 2, 3, 4, 5), 5, "O");
    expect(entries.map((entry) => entry.ply)).toEqual([0, 2, 4, 5]);
  });
});
