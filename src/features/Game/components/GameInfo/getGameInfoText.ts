import type { VariantDescriptor } from "../../engine/gameEngine";

const DRAW_TEXT: Record<VariantDescriptor["drawRule"], string> = {
  "full-board": "when all squares are filled",
  "no-winnable-line":
    "as soon as neither player can complete a line, even with squares left",
  repetition: "when the same position occurs for the third time",
};

/** Rules of the game on the board of `variant`. */
export const getGameInfoText = ({
  rows,
  columns,
  winLength,
  drawRule,
}: Pick<
  VariantDescriptor,
  "rows" | "columns" | "winLength" | "drawRule"
>): string =>
  `Tic-tac-toe is a two-player game played on a ${rows}x${columns} grid. ` +
  `Players take turns marking a square with O or X, trying to get ` +
  `${winLength} in a row horizontally, vertically, or diagonally. The game ` +
  `ends when one player wins, or in a draw ${DRAW_TEXT[drawRule]}.`;
