import { renderToString } from "ink";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { Board } from "@/features/Game/components/Board/Board";
import { getBoardHeight } from "@/features/Game/components/Board/boardAdapter";

describe("getBoardHeight", () => {
  it.each([3, 5, 7, 9, 15])("matches the rendered %i×%i board", (size) => {
    const board = Array.from({ length: size * size }, (_, index) => index + 1);
    const output = renderToString(
      createElement(Board, { board, columns: size, showNumbers: true, selectedCell: -1, smallBoards: size === 9 ? { rows: 3, columns: 3 } : null }),
      { columns: 120 },
    );

    expect(output.split("\n")).toHaveLength(getBoardHeight(size));
  });
});
