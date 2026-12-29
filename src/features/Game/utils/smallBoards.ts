import type {
  PlayerSymbol,
  UltimateState,
  VariantDescriptor,
} from "../engine/gameEngine";

import { NO_SELECTION } from "../constants/gameConstants";

type BoardLayout = Pick<VariantDescriptor, "columns" | "smallBoards">;

/** Names of the nine small boards, in t3core's order: row by row. */
const SMALL_BOARD_NAMES = [
  "top left",
  "top center",
  "top right",
  "middle left",
  "center",
  "middle right",
  "bottom left",
  "bottom center",
  "bottom right",
] as const;

/** The small board that holds a cell, or null on a single board. */
export const getSmallBoardIndex = (
  cell: number,
  { columns, smallBoards }: BoardLayout,
): number | null => {
  if (smallBoards === null) return null;
  const row = Math.floor(Math.floor(cell / columns) / smallBoards.rows);
  const column = Math.floor((cell % columns) / smallBoards.columns);
  return row * (columns / smallBoards.columns) + column;
};

/** Where the next move goes, such as "center board" or "any open board". */
export const getActiveBoardLabel = ({
  activeBoard,
}: Pick<UltimateState, "activeBoard">): string => {
  const name = activeBoard === null ? undefined : SMALL_BOARD_NAMES[activeBoard];
  return name === undefined ? "any open board" : `${name} board`;
};

/**
 * The small board named after the player above the board, or null for none. A
 * quick AI reply keeps the user's prompt while `ultimate` already names the
 * board the AI plays in, so it is left out until the names match again.
 */
export const getPromptedBoardLabel = (
  game: { ultimate: UltimateState | null; currentPlayer: PlayerSymbol },
  promptedPlayer: PlayerSymbol | null,
): string | null =>
  game.ultimate !== null && promptedPlayer === game.currentPlayer
    ? getActiveBoardLabel(game.ultimate)
    : null;

const isSmallBoardCenter = (
  cell: number,
  { columns, smallBoards }: BoardLayout,
): boolean =>
  smallBoards !== null &&
  Math.floor(cell / columns) % smallBoards.rows ===
    Math.floor(smallBoards.rows / 2) &&
  (cell % columns) % smallBoards.columns ===
    Math.floor(smallBoards.columns / 2);

/**
 * Where the cursor goes when the user can move: it stays inside the small
 * board to play in, and otherwise enters it at its center, or at its first
 * free cell when the center is taken. Null leaves the cursor where it is, or
 * adds none with typed input.
 */
export const getCursorTarget = (
  cell: number,
  game: {
    variant: BoardLayout;
    ultimate: UltimateState | null;
    legalMoves: readonly number[];
  },
): number | null => {
  const { variant, ultimate, legalMoves } = game;
  const activeBoard = ultimate?.activeBoard ?? null;
  if (activeBoard === null || cell === NO_SELECTION) return null;
  if (getSmallBoardIndex(cell, variant) === activeBoard) return null;
  const center = legalMoves.find((move) => isSmallBoardCenter(move, variant));
  return center ?? legalMoves[0] ?? null;
};
