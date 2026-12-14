import type {
  BoardSnapshot,
  GameSnapshot,
  HistoryEntry,
  SessionSnapshot,
} from "./types";

import { replayBoard } from "t3core";

/**
 * Positions the game can return to, followed by the current position.
 * t3core lists the restorable positions; in AI mode these are only the
 * user's turns, so an AI opening cannot be undone.
 */
export const getHistoryEntries = (
  session: SessionSnapshot,
): readonly HistoryEntry[] =>
  [...session.undoTargets, session.movesCount].map((ply) => ({ ply }));

/**
 * Board after the first `ply` moves of the game, in the format of `board`.
 * t3core replays the moves; only the previewed position is built, so a long
 * game does not rebuild every earlier board after each move.
 */
export const getHistoryBoard = (
  game: Pick<GameSnapshot, "board" | "moves" | "movesCount" | "variant">,
  ply: number,
): BoardSnapshot =>
  ply === game.movesCount
    ? game.board
    : replayBoard(game.variant, game.moves.slice(0, ply));
