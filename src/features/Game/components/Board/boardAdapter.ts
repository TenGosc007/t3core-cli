import type {
  BoardField,
  BoardSnapshot,
  GameSnapshot,
} from "../../engine/gameEngine";

import {
  BOARD_SIZE,
  NO_SELECTION,
} from "@/features/Game/constants/gameConstants";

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
};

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

/** The cursor cell; AI vs AI has no cursor, because the user only watches. */
export const getSelectedCell = (
  game: Pick<GameSnapshot, "mode">,
  selectedCell: number,
): number => (game.mode === "aivsai" ? NO_SELECTION : selectedCell);

/**
 * @param highlightSelection - False in history mode: the selected cell keeps
 *   its brackets but not the cursor color.
 */
export const toGrid = (
  board: readonly BoardField[],
  selectedCell: number,
  winningLines: WinningLines = NO_LINES,
  highlightSelection = true,
): CellViewModel[][] =>
  Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col) => {
      const index = row * BOARD_SIZE + col;
      const isSelected = index === selectedCell;
      const isWinning = winningLines.some((line) => line.includes(index));
      return {
        index,
        value: board[index],
        isSelected,
        isHighlighted: isSelected && highlightSelection && !isWinning,
        isWinning,
      };
    }),
  );

/** Board to render: a history preview when one is selected, else the game. */
export const getDisplayedBoard = (
  game: Pick<GameSnapshot, "board" | "history">,
  previewIndex: number | null,
): BoardSnapshot =>
  previewIndex === null
    ? game.board
    : (game.history[previewIndex]?.board ?? game.board);
