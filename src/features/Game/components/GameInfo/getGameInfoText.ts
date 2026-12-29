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

/** Rules of a board made of small boards, where a line of them wins. */
const getUltimateText = (
  { rows, columns }: Pick<VariantDescriptor, "rows" | "columns">,
  small: { rows: number; columns: number },
  winLength: number,
): string =>
  `Ultimate tic-tac-toe is played on a ${rows}x${columns} grid of small ` +
  `${small.rows}x${small.columns} boards. ${winLength} in a row wins a small ` +
  `board, and ${winLength} small boards in a row win the game. The square you ` +
  `mark decides which small board your opponent plays in next; if that board ` +
  `has ended, they choose any open one. Numbers show the squares allowed now. ` +
  `The game is a draw as soon as neither player can win ${winLength} small ` +
  `boards in a row.`;

type GameRules = Pick<
  VariantDescriptor,
  "rows" | "columns" | "winLength" | "drawRule" | "markLimit" | "smallBoards"
>;

const getSingleBoardText = ({
  rows,
  columns,
  winLength,
  drawRule,
  markLimit,
}: GameRules): string =>
  `Tic-tac-toe is a two-player game played on a ${rows}x${columns} grid. ` +
  `Players take turns marking a square with O or X, trying to get ` +
  `${winLength} in a row horizontally, vertically, or diagonally. The game ` +
  `ends when one player wins, or in a draw ${DRAW_TEXT[drawRule]}.` +
  getVanishingText(markLimit);

/** Rules of the game on the board of `variant`. */
export const getGameInfoText = (rules: GameRules): string =>
  rules.smallBoards === null
    ? getSingleBoardText(rules)
    : getUltimateText(rules, rules.smallBoards, rules.winLength);
