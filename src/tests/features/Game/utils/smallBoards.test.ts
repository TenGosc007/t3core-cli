import { describe, expect, it } from "vitest";

import {
  getActiveBoardLabel,
  getCursorTarget,
  getPromptedBoardLabel,
  getSmallBoardIndex,
} from "@/features/Game/utils/smallBoards";

const variant = { columns: 9, smallBoards: { rows: 3, columns: 3 } };
const boards = Array.from({ length: 9 }, () => null);

describe("getSmallBoardIndex", () => {
  it("numbers the small boards row by row", () => {
    const corners = [0, 3, 6, 27, 30, 33, 54, 57, 60];
    expect(corners.map((cell) => getSmallBoardIndex(cell, variant))).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(getSmallBoardIndex(80, variant)).toBe(8);
  });

  it("is null on a single board", () => {
    expect(getSmallBoardIndex(4, { columns: 3, smallBoards: null })).toBeNull();
  });
});

describe("getActiveBoardLabel", () => {
  it("names the small board, or any open one", () => {
    expect(getActiveBoardLabel({ activeBoard: 0 })).toBe("top left board");
    expect(getActiveBoardLabel({ activeBoard: 4 })).toBe("center board");
    expect(getActiveBoardLabel({ activeBoard: null })).toBe("any open board");
  });
});

describe("getPromptedBoardLabel", () => {
  const game = { ultimate: { activeBoard: 2, boards }, currentPlayer: "X" } as const;

  it("names the board of the prompted player only", () => {
    expect(getPromptedBoardLabel(game, "X")).toBe("top right board");
    expect(getPromptedBoardLabel(game, "O")).toBeNull();
    expect(getPromptedBoardLabel(game, null)).toBeNull();
    expect(getPromptedBoardLabel({ ...game, ultimate: null }, "X")).toBeNull();
  });
});

describe("getCursorTarget", () => {
  const legalMoves = [60, 61, 62, 69, 70, 71, 78, 79, 80];
  const game = { variant, ultimate: { activeBoard: 8, boards }, legalMoves };

  it("enters the small board at its center", () => {
    expect(getCursorTarget(40, game)).toBe(70);
  });

  it("takes the first free cell when the center is taken", () => {
    const free = legalMoves.filter((cell) => cell !== 70 && cell !== 60);
    expect(getCursorTarget(40, { ...game, legalMoves: free })).toBe(61);
  });

  it("stays inside the small board, when any is allowed, and on other boards", () => {
    expect(getCursorTarget(80, game)).toBeNull();
    expect(
      getCursorTarget(40, { ...game, ultimate: { activeBoard: null, boards } }),
    ).toBeNull();
    expect(getCursorTarget(4, { ...game, ultimate: null })).toBeNull();
  });

  it("adds no cursor with typed input", () => {
    expect(getCursorTarget(-1, game)).toBeNull();
  });
});
