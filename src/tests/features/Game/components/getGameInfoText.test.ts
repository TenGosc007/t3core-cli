import { describe, expect, it } from "vitest";

import { getGameInfoText } from "@/features/Game/components/GameInfo/getGameInfoText";

describe("getGameInfoText", () => {
  it("describes the classic board", () => {
    const text = getGameInfoText({
      rows: 3,
      columns: 3,
      winLength: 3,
      drawRule: "full-board",
      markLimit: null,
      smallBoards: null,
    });

    expect(text).toContain("3x3 grid");
    expect(text).toContain("3 in a row");
    expect(text).toContain("in a draw when all squares are filled");
    expect(text).not.toContain("keeps only");
  });

  it("describes the early draw of a larger board", () => {
    const text = getGameInfoText({
      rows: 7,
      columns: 7,
      winLength: 5,
      drawRule: "no-winnable-line",
      markLimit: null,
      smallBoards: null,
    });

    expect(text).toContain("7x7 grid");
    expect(text).toContain("5 in a row");
    expect(text).toContain("as soon as neither player can complete a line");
  });

  it("describes the Gomoku board", () => {
    const text = getGameInfoText({
      rows: 15,
      columns: 15,
      winLength: 5,
      drawRule: "no-winnable-line",
      markLimit: null,
      smallBoards: null,
    });

    expect(text).toContain("15x15 grid");
    expect(text).toContain("5 in a row");
  });

  it("describes a board with vanishing symbols", () => {
    const text = getGameInfoText({
      rows: 3,
      columns: 3,
      winLength: 3,
      drawRule: "repetition",
      markLimit: 3,
      smallBoards: null,
    });

    expect(text).toContain(
      "in a draw when the same position occurs for the third time",
    );
    expect(text).toContain("keeps only 3 symbols");
  });

  it("describes a board of small boards", () => {
    const text = getGameInfoText({
      rows: 9,
      columns: 9,
      winLength: 3,
      drawRule: "no-winnable-line",
      markLimit: null,
      smallBoards: { rows: 3, columns: 3 },
    });

    expect(text).toContain("9x9 grid of small 3x3 boards");
    expect(text).toContain("3 small boards in a row win the game");
    expect(text).toContain("which small board your opponent plays in next");
  });
});
