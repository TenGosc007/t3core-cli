import type { VariantDescriptor } from "../../engine/gameEngine";

const DRAW_TEXT: Record<VariantDescriptor["drawRule"], string> = {
  "full-board": "when all squares are filled",
  "no-winnable-line":
    "as soon as neither player can complete a line, even with squares left",
  repetition: "when the same position occurs for the third time",
};

/** What happens on a board where a player keeps a limited number of symbols. */
const getVanishingText = (markLimit: number | null): string =>
  markLimit === null
    ? ""
    : ` Each player keeps only ${markLimit} symbols: the next one removes ` +
      `their oldest, shown in ( ), before a win is checked.`;

/** Rules of the game on the board of `variant`. */
export const getGameInfoText = ({
  rows,
  columns,
  winLength,
  drawRule,
  markLimit,
}: Pick<
  VariantDescriptor,
  "rows" | "columns" | "winLength" | "drawRule" | "markLimit"
>): string =>
  `Tic-tac-toe is a two-player game played on a ${rows}x${columns} grid. ` +
  `Players take turns marking a square with O or X, trying to get ` +
  `${winLength} in a row horizontally, vertically, or diagonally. The game ` +
  `ends when one player wins, or in a draw ${DRAW_TEXT[drawRule]}.` +
  getVanishingText(markLimit);
