import type { BoardSnapshot, HistoryEntry, PlayerSymbol } from "./types";

import { PLAYER_SYMBOLS } from "./types";

/** Symbol to move after `ply` moves; O always opens. */
export const getPlayerToMove = (ply: number): PlayerSymbol =>
  PLAYER_SYMBOLS[ply % PLAYER_SYMBOLS.length];

/**
 * Records the position after `ply` moves. Later positions are dropped, so
 * undo and restart truncate the timeline. Returns the same array when the
 * position is already recorded, which keeps snapshots referentially stable.
 */
export const recordPosition = (
  timeline: readonly HistoryEntry[],
  ply: number,
  board: BoardSnapshot,
): readonly HistoryEntry[] => {
  const last = timeline[timeline.length - 1];
  if (last?.ply === ply && last.board === board) return timeline;

  return [...timeline.filter((entry) => entry.ply < ply), { ply, board }];
};

/**
 * Whether undo can return to the position after `ply` moves. Undo restores
 * every move in PvP, but only positions where it is the user's turn in AI
 * mode, so an AI opening cannot be undone.
 */
export const isRestorablePly = (
  ply: number,
  humanSymbol: PlayerSymbol | null,
): boolean => humanSymbol === null || getPlayerToMove(ply) === humanSymbol;

/** Restorable positions followed by the current position. */
export const getHistoryEntries = (
  timeline: readonly HistoryEntry[],
  movesCount: number,
  humanSymbol: PlayerSymbol | null,
): readonly HistoryEntry[] =>
  timeline.filter(
    (entry) =>
      entry.ply === movesCount || isRestorablePly(entry.ply, humanSymbol),
  );
