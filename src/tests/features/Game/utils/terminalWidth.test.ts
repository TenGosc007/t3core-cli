import { renderToString } from "ink";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { Board } from "@/features/Game/components/Board/Board";
import { getBoardWidth } from "@/features/Game/components/Board/boardAdapter";
import { CLI_VARIANTS, getVariantDescriptor } from "@/features/Game/engine/gameEngine";
import {
  getBoardTooWideMessage,
  getHiddenBoardNotice,
  getRequiredColumns,
  getTooNarrowLines,
} from "@/features/Game/utils/terminalWidth";

const GOMOKU = { rows: 15, columns: 15 };

describe("getBoardWidth", () => {
  it.each([3, 5, 7, 9, 15])("matches the rendered %i×%i board", (size) => {
    const board = Array.from({ length: size * size }, (_, index) => index + 1);
    const [firstLine = ""] = renderToString(
      createElement(Board, { board, columns: size, selectedCell: -1, smallBoards: size === 9 ? { rows: 3, columns: 3 } : null }),
      { columns: 200 },
    ).split("\n");

    expect(firstLine.trim()).toHaveLength(getBoardWidth(size, size * size));
  });
});

describe("getRequiredColumns", () => {
  it("needs 97 columns for 15×15 and fits the others in 80", () => {
    const required = CLI_VARIANTS.map((variant) => getRequiredColumns(getVariantDescriptor(variant)));
    expect(required).toEqual([19, 32, 42, 97, 52, 19, 32, 42]);
  });
});

describe("a 9×9 board", () => {
  const board = { rows: 9, columns: 9 };

  it("is refused in a terminal narrower than 52 columns, like 15×15 below 97", () => {
    expect(getRequiredColumns(board)).toBe(52);
    expect(getBoardTooWideMessage(board, 50)).toBe(
      "Terminal too narrow for 9×9: needs 52 columns, has 50. Widen the window or choose a smaller board.",
    );
    expect(getTooNarrowLines(board, { reason: "start", columns: 50 })).toEqual([
      "The game cannot start: the terminal is too narrow for 9×9.",
      "It needs 52 columns; it has 50.",
    ]);
  });
});

describe("messages", () => {
  it("explains a refused board on the board screen", () => {
    expect(getBoardTooWideMessage(GOMOKU, 80)).toBe(
      "Terminal too narrow for 15×15: needs 97 columns, has 80. Widen the window or choose a smaller board.",
    );
  });

  it("says whether the game did not start or was stopped", () => {
    expect(getTooNarrowLines(GOMOKU, { reason: "start", columns: 80 })).toEqual([
      "The game cannot start: the terminal is too narrow for 15×15.",
      "It needs 97 columns; it has 80.",
    ]);
    expect(getTooNarrowLines(GOMOKU, { reason: "stopped", columns: 90 })).toEqual([
      "The game was stopped: the terminal is too narrow for 15×15.",
      "It needs 97 columns; it had 90.",
    ]);
  });

  it("asks to widen the window to see a finished board", () => {
    expect(getHiddenBoardNotice(GOMOKU)).toBe("Widen the terminal to 97 columns to see the 15×15 board.");
  });
});
