import type { VariantDescriptor } from "../engine/gameEngine";

import { getBoardWidth } from "../components/Board/boardAdapter";

/**
 * Columns around the board on the game screen: the app frame's left and
 * right border, and the game screen's padding of 2 on each side.
 */
const GAME_FRAME_COLUMNS = 6;

/** What a board's width depends on. */
export type BoardSize = Pick<VariantDescriptor, "rows" | "columns"> & {
  /** From `useShowFieldNumbers`; numbers make the cells wider. */
  showNumbers: boolean;
};

/** Terminal columns the game screen needs to draw a board without breaking. */
export const getRequiredColumns = ({
  rows,
  columns,
  showNumbers,
}: BoardSize): number =>
  getBoardWidth(columns, rows * columns, showNumbers) + GAME_FRAME_COLUMNS;

/** A board's name in messages, such as "15×15". */
const getBoardLabel = ({ rows, columns }: Pick<BoardSize, "rows" | "columns">): string =>
  `${rows}×${columns}`;

/** Why the game screen shows the narrow-terminal error. */
export type TooNarrow = {
  /** `start`: a game did not start; `stopped`: a running game was stopped. */
  reason: "start" | "stopped";
  /** The terminal's width when it happened. */
  columns: number;
};

/** The board screen's message when a board does not fit. */
export const getBoardTooWideMessage = (size: BoardSize, columns: number) =>
  `Terminal too narrow for ${getBoardLabel(size)}: needs ${getRequiredColumns(size)} columns, has ${columns}. Widen the window or choose a smaller board.`;

/** The game screen's error, as two lines. */
export const getTooNarrowLines = (
  size: BoardSize,
  { reason, columns }: TooNarrow,
): [string, string] => {
  const board = getBoardLabel(size);
  const required = getRequiredColumns(size);
  return reason === "start"
    ? [
        `The game cannot start: the terminal is too narrow for ${board}.`,
        `It needs ${required} columns; it has ${columns}.`,
      ]
    : [
        `The game was stopped: the terminal is too narrow for ${board}.`,
        `It needs ${required} columns; it had ${columns}.`,
      ];
};

/** Shown instead of a finished game's board while the window is too narrow. */
export const getHiddenBoardNotice = (size: BoardSize) =>
  `Widen the terminal to ${getRequiredColumns(size)} columns to see the ${getBoardLabel(size)} board.`;
