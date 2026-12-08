import type {
  BoardField,
  BoardSnapshot,
  GameMove,
  HistoryEntry,
  SessionSnapshot,
} from "./types";

/**
 * Board after the first `ply` moves, in the t3core format: empty cells hold
 * their one-based label and occupied cells hold the player symbol.
 */
const replayMoves = (
  moves: readonly GameMove[],
  ply: number,
  size: number,
): BoardSnapshot => {
  const board: BoardField[] = Array.from({ length: size }, (_, i) => i + 1);
  for (const { player, position } of moves.slice(0, ply)) {
    board[position] = player;
  }
  return Object.freeze(board);
};

/**
 * Positions the game can return to, followed by the current position.
 * t3core lists the restorable positions; in AI mode these are only the
 * user's turns, so an AI opening cannot be undone.
 */
export const getHistoryEntries = (
  session: SessionSnapshot,
): readonly HistoryEntry[] => [
  ...session.undoTargets.map((ply) => ({
    ply,
    board: replayMoves(session.moves, ply, session.board.length),
  })),
  { ply: session.movesCount, board: session.board },
];
