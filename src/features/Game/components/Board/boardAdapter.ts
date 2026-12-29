import type {
  BoardField,
  BoardSnapshot,
  GameSnapshot,
  VanishingState,
} from "../../engine/gameEngine";

import {
  NO_SELECTION,
  SYMBOL_COLORS,
} from "@/features/Game/constants/gameConstants";

import { getHistoryBoard } from "../../engine/gameEngine";

export type CellViewModel = {
  index: number;
  value: BoardField;
  /** Under the cursor; marked with brackets. */
  isSelected: boolean;
  /**
   * Shown in the cursor color: a selected cell outside history previews that
   * is not on a winning line, which keeps its line color.
   */
  isHighlighted: boolean;
  /** Part of a line that won the game. */
  isWinning: boolean;
  /**
   * The AI's latest move, marked with `‹ ›` unless the cursor's brackets or
   * a winning line already mark the cell.
   */
  isLastAIMove: boolean;
  /**
   * The symbol its player's next move removes, marked with `( )` unless the
   * cursor's brackets already mark the cell.
   */
  isVanishing: boolean;
};

/**
 * Whether two cells look the same. `toGrid` builds new cells on every change,
 * so memoized board components compare them by value: moving the cursor then
 * re-renders two cells instead of the whole board.
 */
export const isSameCell = (a: CellViewModel, b: CellViewModel): boolean =>
  a.index === b.index &&
  a.value === b.value &&
  a.isSelected === b.isSelected &&
  a.isHighlighted === b.isHighlighted &&
  a.isWinning === b.isWinning &&
  a.isLastAIMove === b.isLastAIMove &&
  a.isVanishing === b.isVanishing;

/** Whether two rows of cells look the same; see `isSameCell`. */
export const isSameRow = (
  a: readonly CellViewModel[],
  b: readonly CellViewModel[],
): boolean =>
  a.length === b.length &&
  a.every((cell, index) => {
    const other = b[index];
    return other !== undefined && isSameCell(cell, other);
  });

/** Zero-based cell indices of each completed line. */
export type WinningLines = readonly (readonly number[])[];

const NO_LINES: WinningLines = [];

/**
 * Lines completed by the winning move, when `board` shows the game's current
 * position; a history preview shows an earlier position without them. One
 * move can complete two lines. t3core keeps the same array for a position,
 * so the result is stable between renders.
 */
export const getWinningLines = (
  game: Pick<GameSnapshot, "board" | "gameStatus">,
  board: BoardSnapshot,
): WinningLines =>
  board === game.board && game.gameStatus.status === "win"
    ? game.gameStatus.lines
    : NO_LINES;

/**
 * The cell of the AI's latest move, so the user sees at once where it
 * played: in a game against the AI, its last move, which stays marked while
 * it thinks about the next one; in AI vs AI, the latest move. Null in Player
 * vs Player, before the AI has moved, and in a history preview, which shows
 * an earlier position.
 */
export const getLastAIMove = (
  game: Pick<GameSnapshot, "mode" | "humanSymbol" | "moves" | "board">,
  board: BoardSnapshot,
): number | null => {
  if (board !== game.board || game.mode === "pvp") return null;
  for (let i = game.moves.length - 1; i >= 0; i--) {
    const move = game.moves[i];
    if (move && move.player !== game.humanSymbol) return move.position;
  }
  return null;
};

/**
 * The symbols that vanish next, one per player, when `board` shows the game's
 * current position; a history preview shows an earlier one without them. Both
 * players' symbols are marked, so the marks stay the same while the AI replies
 * and the user can plan with the opponent's loss too.
 */
export const getVanishing = (
  game: Pick<GameSnapshot, "board" | "vanishing">,
  board: BoardSnapshot,
): VanishingState | null => (board === game.board ? game.vanishing : null);

/** The cursor cell; AI vs AI has no cursor, because the user only watches. */
export const getSelectedCell = (
  game: Pick<GameSnapshot, "mode">,
  selectedCell: number,
): number => (game.mode === "aivsai" ? NO_SELECTION : selectedCell);

/**
 * Characters of the widest cell label, so every cell of a board has the same
 * width: 1 on 3×3, 2 on 5×5 and 7×7, 3 on 15×15.
 */
export const getCellLabelWidth = (cellCount: number): number =>
  String(cellCount).length;

/**
 * Characters the rendered board takes across: each cell's label with a space
 * or bracket on both sides, and a border before, after and between cells.
 */
export const getBoardWidth = (columns: number, cellCount: number): number =>
  columns * (getCellLabelWidth(cellCount) + 2) + columns + 1;

/**
 * Lines the rendered board takes: a border above, below and between rows.
 * Views that replace the board after a game keep this height, so the screen
 * does not jump.
 */
export const getBoardHeight = (rows: number): number => rows * 2 + 1;

/**
 * Pads a label to `width`: numbers align right, like a column of digits;
 * symbols sit in the middle, one space right of it when the width is even.
 */
const padLabel = (value: BoardField, width: number): string => {
  if (typeof value === "number") {
    return String(value).padStart(width);
  }
  const left = Math.ceil((width - value.length) / 2);
  return value.padStart(value.length + left).padEnd(width);
};

/**
 * A cell's label, padded to `width`: bracketed when selected, between `( )`
 * when its symbol vanishes next, and between `‹ ›` when it is the AI's latest
 * move.
 */
export const formatCell = (
  {
    value,
    isSelected,
    isLastAIMove = false,
    isVanishing = false,
  }: Pick<CellViewModel, "value" | "isSelected"> &
    Partial<Pick<CellViewModel, "isLastAIMove" | "isVanishing">>,
  width: number,
): string => {
  const label = padLabel(value, width);
  if (isSelected) return `[${label}]`;
  if (isVanishing) return `(${label})`;
  return isLastAIMove ? `‹${label}›` : ` ${label} `;
};

/** How a cell's label is drawn. */
export type CellStyle = {
  color: "yellow" | "green" | "red" | "gray";
  bold: boolean;
  dimColor: boolean;
  inverse: boolean;
};

/**
 * The cursor is yellow, O and X take their colors, and empty fields show a
 * dimmed gray number, fainter than the gray board frame, so the symbols
 * stand out. A symbol that vanishes next is dimmed. `isDim` dims the whole
 * board, as while the AI is thinking.
 */
export const getCellStyle = (
  cell: Pick<CellViewModel, "value" | "isHighlighted" | "isWinning"> &
    Partial<Pick<CellViewModel, "isVanishing">>,
  isDim: boolean,
): CellStyle => {
  const inverse = cell.isWinning;
  if (cell.isHighlighted) {
    return { color: "yellow", bold: true, dimColor: isDim, inverse };
  }
  if (typeof cell.value === "number") {
    return { color: "gray", bold: false, dimColor: true, inverse };
  }
  return {
    color: SYMBOL_COLORS[cell.value],
    bold: !cell.isVanishing,
    dimColor: isDim || cell.isVanishing === true,
    inverse,
  };
};

/**
 * @param columns - Cells per row; the board has `board.length / columns` rows.
 * @param highlightSelection - False in history mode: the selected cell keeps
 *   its brackets but not the cursor color.
 * @param lastAIMove - The cell to mark as the AI's latest move, or null.
 * @param vanishing - The cells of the symbols that vanish next, or null.
 */
export const toGrid = (
  board: readonly BoardField[],
  columns: number,
  selectedCell: number,
  winningLines: WinningLines = NO_LINES,
  highlightSelection = true,
  lastAIMove: number | null = null,
  vanishing: VanishingState | null = null,
): CellViewModel[][] =>
  Array.from({ length: Math.ceil(board.length / columns) }, (_, row) =>
    Array.from({ length: columns }, (_, col) => {
      const index = row * columns + col;
      const isSelected = index === selectedCell;
      const isWinning = winningLines.some((line) => line.includes(index));
      return {
        index,
        value: board[index],
        isSelected,
        isHighlighted: isSelected && highlightSelection && !isWinning,
        isWinning,
        isLastAIMove: index === lastAIMove && !isSelected && !isWinning,
        isVanishing: index === vanishing?.O || index === vanishing?.X,
      };
    }),
  );

/** Board to render: a history preview when one is selected, else the game. */
export const getDisplayedBoard = (
  game: Pick<GameSnapshot, "board" | "history" | "moves" | "movesCount" | "variant">,
  previewIndex: number | null,
): BoardSnapshot => {
  const entry = previewIndex === null ? undefined : game.history[previewIndex];
  return entry === undefined ? game.board : getHistoryBoard(game, entry.ply);
};
