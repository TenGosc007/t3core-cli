import type {
  BoardField,
  BoardSnapshot,
  GameSnapshot,
  PlayerSymbol,
  VanishingState,
} from "../../engine/gameEngine";
import type { LocalPlayer } from "../../utils/localSymbol";

import {
  NO_SELECTION,
  SYMBOL_COLORS,
} from "@/features/Game/constants/gameConstants";

import { getHistoryBoard } from "../../engine/gameEngine";
import { getLocalSymbol } from "../../utils/localSymbol";
import { getSmallBoardIndex } from "../../utils/smallBoards";

/** What an empty cell shows: its number, a dot or nothing. */
type EmptyMark = "number" | "dot" | "blank";

export type CellViewModel = {
  index: number;
  /** The cell's label: its number, its symbol, or who won its small board. */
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
   * The opponent's latest move, marked with `‹ ›` unless the cursor's brackets or
   * a winning line already mark the cell.
   */
  isLastOpponentMove: boolean;
  /**
   * The symbol its player's next move removes, marked with `( )` unless the
   * cursor's brackets already mark the cell.
   */
  isVanishing: boolean;
  /** What the cell shows while it is empty; see `getEmptyMark`. */
  emptyMark: EmptyMark;
  /** In a small board that ended in a draw; dimmed. */
  isDrawn: boolean;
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
  a.isLastOpponentMove === b.isLastOpponentMove &&
  a.isVanishing === b.isVanishing &&
  a.emptyMark === b.emptyMark &&
  a.isDrawn === b.isDrawn;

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
 * The cell of the opponent's latest move, so the user sees at once where it
 * was played: against the AI or online, the opponent's last move, which stays
 * marked until the next one; in AI vs AI, the latest move. Null when both
 * players share the terminal, before the opponent has moved, and in a history
 * preview, which shows an earlier position.
 */
export const getLastOpponentMove = (
  game: Pick<GameSnapshot, "mode" | "moves" | "board"> & LocalPlayer,
  board: BoardSnapshot,
): number | null => {
  const localSymbol = getLocalSymbol(game);
  const isShared = game.mode === "pvp" && localSymbol === null;
  if (board !== game.board || isShared) return null;
  for (let i = game.moves.length - 1; i >= 0; i--) {
    const move = game.moves[i];
    if (move && move.player !== localSymbol) return move.position;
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

/** What Ultimate adds to a cell; see `CellViewModel`. */
export type UltimateCell = Pick<CellViewModel, "isDrawn"> & {
  /** False where the rules do not allow the next move. */
  isPlayable: boolean;
  /** Who won the cell's small board; every cell of it shows this symbol. */
  wonBy: PlayerSymbol | null;
};

/**
 * What Ultimate adds to each cell when `board` shows the game's current
 * position. Null on the other boards and in a history preview, which shows an
 * earlier position with every symbol as it was played.
 */
export const getUltimateCells = (
  game: Pick<GameSnapshot, "board" | "variant" | "ultimate" | "legalMoves">,
  board: BoardSnapshot,
): readonly UltimateCell[] | null => {
  const { ultimate, variant } = game;
  if (ultimate === null || board !== game.board) return null;
  const legalMoves = new Set(game.legalMoves);
  return board.map((_, cell) => {
    const smallBoard = getSmallBoardIndex(cell, variant);
    const result = smallBoard === null ? null : ultimate.boards[smallBoard];
    return {
      isPlayable: legalMoves.has(cell),
      isDrawn: result === "draw",
      wonBy: result === "O" || result === "X" ? result : null,
    };
  });
};

/** The cursor cell; AI vs AI has no cursor, because the user only watches. */
export const getSelectedCell = (
  game: Pick<GameSnapshot, "mode">,
  selectedCell: number,
): number => (game.mode === "aivsai" ? NO_SELECTION : selectedCell);

/**
 * Characters of the widest cell label, so every cell of a board has the same
 * width. With field numbers: 1 on 3×3, 2 on 5×5, 7×7 and 9×9, 3 on 15×15.
 * Without them always 1, which puts every symbol in the middle of its cell.
 */
export const getCellLabelWidth = (
  cellCount: number,
  showNumbers: boolean,
): number => (showNumbers ? String(cellCount).length : 1);

/**
 * Characters the rendered board takes across: each cell's label with a space
 * or bracket on both sides, and a border before, after and between cells.
 */
export const getBoardWidth = (
  columns: number,
  cellCount: number,
  showNumbers: boolean,
): number =>
  columns * (getCellLabelWidth(cellCount, showNumbers) + 2) + columns + 1;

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

const DOT = "·";

/**
 * With numbers, a dot marks an empty cell where the next move is not allowed.
 * Without them, a dot marks the cells to choose from and the others are blank.
 */
const getEmptyMark = (showNumbers: boolean, isPlayable: boolean): EmptyMark => {
  if (showNumbers) return isPlayable ? "number" : "dot";
  return isPlayable ? "dot" : "blank";
};

const formatEmptyLabel = (
  value: number,
  mark: EmptyMark,
  width: number,
): string => {
  if (mark === "number") return padLabel(value, width);
  return (mark === "dot" ? DOT : "").padStart(width);
};

/**
 * A cell's label, padded to `width`: bracketed when selected, between `( )`
 * when its symbol vanishes next, and between `‹ ›` when it is the opponent's
 * latest move.
 */
export const formatCell = (
  {
    value,
    isSelected,
    isLastOpponentMove = false,
    isVanishing = false,
    emptyMark = "number",
  }: Pick<CellViewModel, "value" | "isSelected"> &
    Partial<
      Pick<CellViewModel, "isLastOpponentMove" | "isVanishing" | "emptyMark">
    >,
  width: number,
): string => {
  const label =
    typeof value === "number"
      ? formatEmptyLabel(value, emptyMark, width)
      : padLabel(value, width);
  if (isSelected) return `[${label}]`;
  if (isVanishing) return `(${label})`;
  return isLastOpponentMove ? `‹${label}›` : ` ${label} `;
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
 * dimmed gray number or dot, fainter than the gray board frame, so the
 * symbols stand out. A symbol that vanishes next and a drawn small board are dimmed.
 * `isDim` dims the whole board, as while the AI is thinking.
 */
export const getCellStyle = (
  cell: Pick<CellViewModel, "value" | "isHighlighted" | "isWinning"> &
    Partial<Pick<CellViewModel, "isVanishing" | "isDrawn">>,
  isDim: boolean,
): CellStyle => {
  const inverse = cell.isWinning;
  if (cell.isHighlighted) {
    return { color: "yellow", bold: true, dimColor: isDim, inverse };
  }
  if (typeof cell.value === "number") {
    return { color: "gray", bold: false, dimColor: true, inverse };
  }
  const isFaded = cell.isVanishing === true || cell.isDrawn === true;
  return {
    color: SYMBOL_COLORS[cell.value],
    bold: !isFaded,
    dimColor: isDim || isFaded,
    inverse,
  };
};

/** What is marked on the board besides the symbols. */
export type BoardMarks = {
  /** Numbers the empty cells; see `useShowFieldNumbers`. */
  showNumbers: boolean;
  /** Lines to highlight; pass them only for the board they belong to. */
  winningLines?: WinningLines;
  /**
   * False in history mode: the selected cell keeps its brackets but not the
   * cursor color.
   */
  highlightSelection?: boolean;
  /** The cell of the opponent's latest move; see `getLastOpponentMove`. */
  lastOpponentMove?: number | null;
  /** The symbols that vanish next; see `getVanishing`. */
  vanishing?: VanishingState | null;
  /** The small boards of Ultimate, cell by cell; see `getUltimateCells`. */
  ultimateCells?: readonly UltimateCell[] | null;
};

/**
 * @param columns - Cells per row; the board has `board.length / columns` rows.
 */
export const toGrid = (
  board: readonly BoardField[],
  columns: number,
  selectedCell: number,
  {
    showNumbers,
    winningLines = NO_LINES,
    highlightSelection = true,
    lastOpponentMove = null,
    vanishing = null,
    ultimateCells = null,
  }: BoardMarks,
): CellViewModel[][] =>
  Array.from({ length: Math.ceil(board.length / columns) }, (_, row) =>
    Array.from({ length: columns }, (_, col) => {
      const index = row * columns + col;
      const isSelected = index === selectedCell;
      const isWinning = winningLines.some((line) => line.includes(index));
      const ultimate = ultimateCells?.[index];
      const value = ultimate?.wonBy ?? board[index];
      return {
        index,
        value,
        isSelected,
        isHighlighted: isSelected && highlightSelection && !isWinning,
        isWinning,
        // Once the user wins the small board, the cell shows their symbol.
        isLastOpponentMove:
          index === lastOpponentMove &&
          !isSelected &&
          !isWinning &&
          value === board[index],
        isVanishing: index === vanishing?.O || index === vanishing?.X,
        emptyMark: getEmptyMark(showNumbers, ultimate?.isPlayable ?? true),
        isDrawn: ultimate?.isDrawn ?? false,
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
