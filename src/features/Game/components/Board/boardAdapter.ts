import type {
  BoardField,
  BoardSnapshot,
  GameSnapshot,
} from "../../engine/gameEngine";

import { BOARD_SIZE } from "@/features/Game/constants/gameConstants";

export type CellViewModel = {
  index: number;
  value: BoardField;
  isSelected: boolean;
};

export const toGrid = (
  board: readonly BoardField[],
  selectedCell: number,
): CellViewModel[][] =>
  Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col) => {
      const index = row * BOARD_SIZE + col;
      return {
        index,
        value: board[index],
        isSelected: index === selectedCell,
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
