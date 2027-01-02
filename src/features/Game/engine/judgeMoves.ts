import type { CliVariant, GameMove } from "./types";

import { IllegalMoveError, replayPosition } from "t3core";

import { PLAYER_SYMBOLS } from "./types";

/** The moves of a game from its cells; O starts and the players alternate. */
export const toGameMoves = (cells: readonly number[]): GameMove[] =>
  cells.map((position, index) => ({
    player: PLAYER_SYMBOLS[index % 2 === 0 ? 0 : 1],
    position,
  }));

/** What the rules say about the cells played from an empty board, O first. */
export const judgeMoves = (
  variant: CliVariant,
  cells: readonly number[],
): "running" | "finished" | "illegal" => {
  try {
    const { gameStatus } = replayPosition(variant, toGameMoves(cells));
    return gameStatus.status === "running" ? "running" : "finished";
  } catch (error) {
    // Anything else, such as an unknown variant, is not about the moves.
    if (error instanceof IllegalMoveError) return "illegal";
    throw error;
  }
};
