import type {
  GamePosition,
  GameSnapshot,
  HistoryEntry,
  SessionSnapshot,
  VariantDescriptor,
} from "./types";
import type { ReplayedPosition } from "t3core";

import { replayPosition } from "t3core";

import { getSmallBoardIndex } from "../utils/smallBoards";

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
 * Cells the rules allow next. t3core lists them for a session, but not for
 * replayed moves; a test compares both.
 */
const getLegalMoves = (
  variant: VariantDescriptor,
  { board, gameStatus, ultimate }: ReplayedPosition,
): readonly number[] => {
  if (gameStatus.status !== "running") return [];
  const isAllowed = (cell: number) => {
    const smallBoard = getSmallBoardIndex(cell, variant);
    if (ultimate === null || smallBoard === null) return true;
    return ultimate.activeBoard === null
      ? ultimate.boards[smallBoard] === null
      : ultimate.activeBoard === smallBoard;
  };
  return board.flatMap((field, cell) =>
    typeof field === "number" && isAllowed(cell) ? [cell] : [],
  );
};

/**
 * The position after the first `ply` moves of the game, with everything the
 * board shows. t3core replays the moves; only the previewed position is
 * built, so a long game does not rebuild every earlier one after each move.
 * The current position is the game itself.
 */
export const getHistoryPosition = (
  game: GamePosition & Pick<GameSnapshot, "movesCount" | "variant">,
  ply: number,
): GamePosition => {
  if (ply === game.movesCount) return game;
  const moves = game.moves.slice(0, ply);
  const position = replayPosition(game.variant, moves);
  return {
    ...position,
    moves,
    legalMoves: getLegalMoves(game.variant, position),
  };
};
