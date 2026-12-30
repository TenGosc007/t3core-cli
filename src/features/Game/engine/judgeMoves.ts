import type { CliVariant } from "./types";

import { replayBoard, TicTacToe } from "t3core";

import { PLAYER_SYMBOLS } from "./types";

const isLegal = (variant: CliVariant, cells: readonly number[]): boolean => {
  const moves = cells.map((position, index) => ({
    player: PLAYER_SYMBOLS[index % 2 === 0 ? 0 : 1],
    position,
  }));
  try {
    replayBoard(variant, moves);
    return true;
  } catch {
    return false;
  }
};

const getCellCount = (variant: CliVariant): number => {
  const size = TicTacToe.getVariants().find(({ id }) => id === variant);
  return size ? size.rows * size.columns : 0;
};

/**
 * What the rules say about the cells played from an empty board, O first.
 *
 * `replayBoard` refuses a move after the end of a game, so a game without any
 * legal next move is finished. t3core 4.1 adds `replayPosition`, which reports
 * the result directly; use it here after the upgrade.
 */
export const judgeMoves = (
  variant: CliVariant,
  moves: readonly number[],
): "running" | "finished" | "illegal" => {
  if (!isLegal(variant, moves)) return "illegal";
  const hasNextMove = Array.from({ length: getCellCount(variant) }).some(
    (_, cell) => isLegal(variant, [...moves, cell]),
  );
  return hasNextMove ? "running" : "finished";
};
