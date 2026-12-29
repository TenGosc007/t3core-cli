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
    });

    expect(text).toContain(
      "in a draw when the same position occurs for the third time",
    );
    expect(text).toContain("keeps only 3 symbols");
  });
});
