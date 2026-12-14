import { describe, expect, it } from "vitest";

import {
  formatCell,
  getCellLabelWidth,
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
    expect(winningIndices(toGrid(board, 3, 4))).toEqual([]);
  });

  it("marks the cells of the winning line", () => {
    expect(winningIndices(toGrid(board, 3, 4, [[0, 1, 2]]))).toEqual([0, 1, 2]);
  });

  it("marks every cell of two lines completed at once", () => {
    const lines = [
      [0, 1, 2],
      [0, 4, 8],
    ];

    expect(winningIndices(toGrid(board, 3, 4, lines))).toEqual([0, 1, 2, 4, 8]);
  });
});

describe("toGrid on larger boards", () => {
  it.each([5, 7])("lays out %i rows of %i cells", (size) => {
    const cells = Array.from({ length: size * size }, (_, i) => i + 1);
    const grid = toGrid(cells, size, -1);

    expect(grid).toHaveLength(size);
    expect(grid.every((row) => row.length === size)).toBe(true);
    expect(grid[1][0].index).toBe(size);
    expect(grid[size - 1][size - 1].value).toBe(size * size);
  });
});

describe("formatCell", () => {
  it.each([
    [9, 1],
    [25, 2],
    [49, 2],
    [225, 3],
  ])("sizes labels of a board with %i cells to %i characters", (cells, width) => {
    expect(getCellLabelWidth(cells)).toBe(width);
  });

  it("gives every cell of a board the same width", () => {
    const width = getCellLabelWidth(25);
    const contents = [
      formatCell({ value: 7, isSelected: false }, width),
      formatCell({ value: 25, isSelected: true }, width),
      formatCell({ value: "O", isSelected: false }, width),
      formatCell({ value: "X", isSelected: true }, width),
    ];

    expect(contents).toEqual(["  7 ", "[25]", "  O ", "[ X]"]);
  });

  it("keeps the 3x3 cells unchanged", () => {
    expect(formatCell({ value: 5, isSelected: false }, 1)).toBe(" 5 ");
    expect(formatCell({ value: "O", isSelected: true }, 1)).toBe("[O]");
  });

  it("centers symbols in the 3-character labels of 15x15", () => {
    const width = getCellLabelWidth(225);
    const contents = [
      formatCell({ value: 123, isSelected: false }, width),
      formatCell({ value: 7, isSelected: true }, width),
      formatCell({ value: "X", isSelected: false }, width),
      formatCell({ value: "O", isSelected: true }, width),
    ];

    expect(contents).toEqual([" 123 ", "[  7]", "  X  ", "[ O ]"]);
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
    const selected = cell(toGrid(board, 3, 5), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(true);
  });

  it("keeps only the brackets in history mode", () => {
    const selected = cell(toGrid(board, 3, 5, [], false), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("keeps the line color on a selected winning cell", () => {
    const selected = cell(toGrid(board, 3, 1, [[0, 1, 2]]), 1);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("highlights no other cell", () => {
    const highlighted = toGrid(board, 3, 5)
      .reduce((cells, row) => cells.concat(row), [])
      .filter((item) => item.isHighlighted);
    expect(highlighted.map((item) => item.index)).toEqual([5]);
  });
});
