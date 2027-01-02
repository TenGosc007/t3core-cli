import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import {
  formatCell,
  getCellLabelWidth,
  getCellStyle,
  getLastOpponentMove,
  getSelectedCell,
  getUltimateCells,
  getVanishing,
  getWinningLines,
  isSameCell,
  toGrid,
} from "@/features/Game/components/Board/boardAdapter";

/** A board for typed input, with a number in every empty cell. */
const numberedGrid = (
  cells: Parameters<typeof toGrid>[0],
  columns: number,
  selectedCell: number,
  marks: Partial<Parameters<typeof toGrid>[3]> = {},
) => toGrid(cells, columns, selectedCell, { showNumbers: true, ...marks });

const winningIndices = (grid: ReturnType<typeof toGrid>) =>
  grid
    .reduce((cells, row) => cells.concat(row), [])
    .filter((cell) => cell.isWinning)
    .map((cell) => cell.index);

const board = ["O", "O", "O", "X", "X", 6, 7, 8, 9] as const;

describe("getWinningLines", () => {
  const lines = [[0, 1, 2]];
  const won = { board, gameStatus: { status: "win", winner: "O", reason: "line", lines } } as const;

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
      getWinningLines({ board, gameStatus: { status: "draw", reason: "position" } }, board),
    ).toBe(running);
  });
});

describe("toGrid", () => {
  it("marks no cell as winning by default", () => {
    expect(winningIndices(numberedGrid(board, 3, 4))).toEqual([]);
  });

  it("marks the cells of the winning line", () => {
    expect(winningIndices(numberedGrid(board, 3, 4, { winningLines: [[0, 1, 2]] }))).toEqual([0, 1, 2]);
  });

  it("marks every cell of two lines completed at once", () => {
    const lines = [
      [0, 1, 2],
      [0, 4, 8],
    ];

    expect(winningIndices(numberedGrid(board, 3, 4, { winningLines: lines }))).toEqual([0, 1, 2, 4, 8]);
  });
});

describe("toGrid on larger boards", () => {
  it.each([5, 7])("lays out %i rows of %i cells", (size) => {
    const cells = Array.from({ length: size * size }, (_, i) => i + 1);
    const grid = numberedGrid(cells, size, -1);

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
    expect(getCellLabelWidth(cells, true)).toBe(width);
    expect(getCellLabelWidth(cells, false)).toBe(1);
  });

  it("gives every cell of a board the same width", () => {
    const width = getCellLabelWidth(25, true);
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
    const width = getCellLabelWidth(225, true);
    const contents = [
      formatCell({ value: 123, isSelected: false }, width),
      formatCell({ value: 7, isSelected: true }, width),
      formatCell({ value: "X", isSelected: false }, width),
      formatCell({ value: "O", isSelected: true }, width),
    ];

    expect(contents).toEqual([" 123 ", "[  7]", "  X  ", "[ O ]"]);
  });
});

describe("a board without field numbers", () => {
  const position = ["O", 2, 3, "X"] as const;
  const labels = (marks: Partial<Parameters<typeof toGrid>[3]>, selected = -1) =>
    toGrid(position, 2, selected, { showNumbers: false, ...marks })
      .flat()
      .map((cell) => formatCell(cell, getCellLabelWidth(225, false)));

  it("shows a dot in every empty cell and centers every label", () => {
    expect(labels({}, 1)).toEqual([" O ", "[·]", " · ", " X "]);
  });

  it("leaves the cells blank where the next move is not allowed", () => {
    const cell = { isDrawn: false, wonBy: null };
    const ultimateCells = [false, true, false, false].map((isPlayable) => ({ ...cell, isPlayable }));
    expect(labels({ ultimateCells })).toEqual([" O ", " · ", "   ", " X "]);
    expect(labels({ ultimateCells }, 2)[2]).toBe("[ ]");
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
    const selected = cell(numberedGrid(board, 3, 5), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(true);
  });

  it("keeps only the brackets in history mode", () => {
    const selected = cell(numberedGrid(board, 3, 5, { highlightSelection: false }), 5);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("keeps the line color on a selected winning cell", () => {
    const selected = cell(numberedGrid(board, 3, 1, { winningLines: [[0, 1, 2]] }), 1);
    expect(selected.isSelected).toBe(true);
    expect(selected.isHighlighted).toBe(false);
  });

  it("highlights no other cell", () => {
    const highlighted = numberedGrid(board, 3, 5)
      .reduce((cells, row) => cells.concat(row), [])
      .filter((item) => item.isHighlighted);
    expect(highlighted.map((item) => item.index)).toEqual([5]);
  });
});

describe("getLastOpponentMove", () => {
  // O at 0, X at 4, O at 1, X at 8.
  const moves = [
    { player: "O", position: 0 },
    { player: "X", position: 4 },
    { player: "O", position: 1 },
    { player: "X", position: 8 },
  ] as const;
  const position = ["O", "O", 3, 4, "X", 6, 7, 8, "X"] as const;
  const game = (overrides: Partial<Parameters<typeof getLastOpponentMove>[0]> = {}) => ({
    mode: "ai" as const,
    humanSymbol: "O" as const,
    moves,
    board: position,
    ...overrides,
  });

  it("marks the AI's latest move in a game against the AI", () => {
    const current = game();
    expect(getLastOpponentMove(current, current.board)).toBe(8);
  });

  it("keeps the AI's move marked after the user's reply", () => {
    const current = game({ moves: [...moves, { player: "O", position: 2 }] });
    expect(getLastOpponentMove(current, current.board)).toBe(8);
  });

  it("marks the AI's move when the user plays X", () => {
    const current = game({ humanSymbol: "X" });
    expect(getLastOpponentMove(current, current.board)).toBe(1);
  });

  it("marks the latest move in AI vs AI", () => {
    const current = game({ mode: "aivsai", humanSymbol: null });
    expect(getLastOpponentMove(current, current.board)).toBe(8);
  });

  it("marks nothing in Player vs Player", () => {
    const current = game({ mode: "pvp", humanSymbol: null });
    expect(getLastOpponentMove(current, current.board)).toBeNull();
  });

  it("marks nothing before the AI has moved", () => {
    const current = game({ moves: [moves[0]] });
    expect(getLastOpponentMove(current, current.board)).toBeNull();
  });

  it("marks nothing in a history preview", () => {
    expect(getLastOpponentMove(game(), ["O", 2, 3, 4, "X", 6, 7, 8, 9])).toBeNull();
  });
});

describe("the AI's latest move on the grid", () => {
  const cell = (grid: ReturnType<typeof toGrid>, index: number) =>
    grid[Math.floor(index / 3)][index % 3];

  it("marks only that cell, between ‹ ›", () => {
    const grid = numberedGrid(board, 3, -1, { lastOpponentMove: 4 });
    const marked = grid
      .reduce((cells, row) => cells.concat(row), [])
      .filter((item) => item.isLastOpponentMove);
    expect(marked.map((item) => item.index)).toEqual([4]);
    expect(formatCell(cell(grid, 4), 1)).toBe("‹X›");
  });

  it("gives way to the cursor's brackets", () => {
    const selected = cell(numberedGrid(board, 3, 4, { lastOpponentMove: 4 }), 4);
    expect(selected.isLastOpponentMove).toBe(false);
    expect(formatCell(selected, 1)).toBe("[X]");
  });

  it("gives way to a winning line", () => {
    expect(cell(numberedGrid(board, 3, -1, { winningLines: [[0, 1, 2]], lastOpponentMove: 2 }), 2).isLastOpponentMove).toBe(false);
  });

  it("keeps the cell width", () => {
    expect(formatCell({ value: "X", isSelected: false, isLastOpponentMove: true }, 3)).toBe("‹ X ›");
  });
});

describe("symbols that vanish next", () => {
  const vanishing = { O: 0, X: 3 };
  const cells = (grid: ReturnType<typeof toGrid>) => grid.flat();

  it("shows them on the current board, not in a history preview", () => {
    expect(getVanishing({ board, vanishing }, board)).toBe(vanishing);
    expect(getVanishing({ board, vanishing }, [...board])).toBeNull();
  });

  it("marks the symbol of each player, between ( )", () => {
    const marked = cells(numberedGrid(board, 3, -1, { vanishing })).filter(
      (cell) => cell.isVanishing,
    );
    expect(marked.map((cell) => cell.index)).toEqual([0, 3]);
    expect(marked.map((cell) => formatCell(cell, 1))).toEqual(["(O)", "(X)"]);
    expect(getCellStyle(marked[0], false)).toMatchObject({
      color: "green",
      bold: false,
      dimColor: true,
    });
  });

  it("marks nothing while both players are below the limit", () => {
    const grid = numberedGrid(board, 3, -1, { vanishing: { O: null, X: null } });
    expect(cells(grid).some((cell) => cell.isVanishing)).toBe(false);
  });

  it("gives way to the cursor's brackets", () => {
    const [selected] = cells(numberedGrid(board, 3, 0, { vanishing }));
    expect(formatCell(selected, 1)).toBe("[O]");
  });

  it("redraws a cell whose symbol becomes the next to vanish", () => {
    const [before] = cells(numberedGrid(board, 3, -1));
    const [after] = cells(numberedGrid(board, 3, -1, { vanishing }));
    expect(isSameCell(before, after)).toBe(false);
  });
});

describe("small boards of Ultimate", () => {
  const position = Array.from({ length: 81 }, (_, index) => index + 1);
  const game = {
    board: position,
    variant: {
      ...TicTacToe.getCapabilities({ variant: "ultimate-9x9" }).variant,
    },
    ultimate: {
      activeBoard: 0,
      boards: [null, "X", "draw", null, null, null, null, null, null],
    },
    legalMoves: [0, 1, 2, 9, 10, 11, 18, 19, 20],
  } as const;
  const cellsOf = () =>
    numberedGrid(position, 9, -1, { ultimateCells: getUltimateCells(game, position) }).flat();

  it("numbers only the fields where the next move may go", () => {
    const cells = cellsOf();
    expect(formatCell(cells[1], 2)).toBe("  2 ");
    expect(formatCell(cells[80], 2)).toBe("  · ");
  });

  it("shows the winner in every field of a won board and dims a drawn one", () => {
    const cells = cellsOf();
    expect([3, 4, 5, 12, 13, 14, 21, 22, 23].every((i) => cells[i].value === "X")).toBe(true);
    expect(getCellStyle({ ...cells[6], value: "O" }, false)).toMatchObject({
      bold: false,
      dimColor: true,
    });
  });

  it("drops the AI's mark once the user has won its small board", () => {
    const played = position.map((field, index) => (index === 4 ? "O" : field));
    const ultimateCells = getUltimateCells({ ...game, board: played }, played);
    const grid = numberedGrid(played, 9, -1, { ultimateCells, lastOpponentMove: 4 });
    expect(grid.flat()[4]).toMatchObject({ value: "X", isLastOpponentMove: false });
  });

  it("adds nothing to a history preview or to another board", () => {
    expect(getUltimateCells(game, [...position])).toBeNull();
    expect(getUltimateCells({ ...game, ultimate: null }, position)).toBeNull();
  });
});

describe("getCellStyle", () => {
  const empty = { value: 7, isHighlighted: false, isWinning: false };

  it("dims the number of an empty field below the gray frame", () => {
    expect(getCellStyle(empty, false)).toEqual({
      color: "gray",
      bold: false,
      dimColor: true,
      inverse: false,
    });
  });

  it("keeps the cursor on an empty field yellow and bright", () => {
    expect(getCellStyle({ ...empty, isHighlighted: true }, false)).toMatchObject({
      color: "yellow",
      bold: true,
      dimColor: false,
    });
  });

  it("shows O and X in their colors, dimmed only with the whole board", () => {
    const symbol = { value: "X", isHighlighted: false, isWinning: false } as const;
    expect(getCellStyle(symbol, false)).toMatchObject({ color: "red", bold: true, dimColor: false });
    expect(getCellStyle(symbol, true)).toMatchObject({ dimColor: true });
  });

  it("inverts the cells of a winning line", () => {
    const winning = { value: "O", isHighlighted: false, isWinning: true } as const;
    expect(getCellStyle(winning, false)).toMatchObject({ color: "green", inverse: true });
  });
});
