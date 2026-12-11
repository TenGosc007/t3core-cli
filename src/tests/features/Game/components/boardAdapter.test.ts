import { describe, expect, it } from "vitest";

import {
  getSelectedCell,
  getWinningLines,
  toGrid,
} from "@/features/Game/components/Board/boardAdapter";

const winningIndices = (grid: ReturnType<typeof toGrid>) =>
  grid
    .reduce((cells, row) => cells.concat(row), [])
    .filter((cell) => cell.isWinning)
    .map((cell) => cell.index);

const board = ["O", "O", "O", "X", "X", 6, 7, 8, 9] as const;

describe("getWinningLines", () => {
  const lines = [[0, 1, 2]];
  const won = { board, gameStatus: { status: "win", winner: "O", lines } } as const;

  it("returns the lines of a win on the current board", () => {
    expect(getWinningLines(won, board)).toBe(lines);
  });

  it("returns no lines for an earlier position previewed from history", () => {
    const earlier = ["O", "O", 3, "X", "X", 6, 7, 8, 9] as const;

    expect(getWinningLines(won, earlier)).toEqual([]);
  });

  it("returns the same empty list for a running game and a draw", () => {
    const running = getWinningLines(
      { board, gameStatus: { status: "running" } },
      board,
    );

    expect(running).toEqual([]);
    expect(
      getWinningLines({ board, gameStatus: { status: "draw" } }, board),
    ).toBe(running);
  });
});

describe("toGrid", () => {
  it("marks no cell as winning by default", () => {
    expect(winningIndices(toGrid(board, 4))).toEqual([]);
  });

  it("marks the cells of the winning line", () => {
    expect(winningIndices(toGrid(board, 4, [[0, 1, 2]]))).toEqual([0, 1, 2]);
  });

  it("marks every cell of two lines completed at once", () => {
    const lines = [
      [0, 1, 2],
      [0, 4, 8],
    ];

    expect(winningIndices(toGrid(board, 4, lines))).toEqual([0, 1, 2, 4, 8]);
  });
});

describe("getSelectedCell", () => {
  it.each(["pvp", "ai"] as const)("keeps the cursor in the %s mode", (mode) => {
    expect(getSelectedCell({ mode }, 4)).toBe(4);
  });

  it("hides the cursor while watching AI vs AI", () => {
    expect(getSelectedCell({ mode: "aivsai" }, 4)).toBe(-1);
  });
});

describe("toGrid selection", () => {
  const cell = (grid: ReturnType<typeof toGrid>, index: number) =>
    grid[Math.floor(index / 3)][index % 3];

  it("highlights the selected cell", () => {
    const selected = cell(toGrid(board, 5), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(true);
  });

  it("keeps only the brackets in history mode", () => {
    const selected = cell(toGrid(board, 5, [], false), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("keeps the line color on a selected winning cell", () => {
    const selected = cell(toGrid(board, 1, [[0, 1, 2]]), 1);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("highlights no other cell", () => {
    const highlighted = toGrid(board, 5)
      .reduce((cells, row) => cells.concat(row), [])
      .filter((item) => item.isHighlighted);
    expect(highlighted.map((item) => item.index)).toEqual([5]);
  });
});
