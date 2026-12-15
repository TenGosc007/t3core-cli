import { describe, expect, it } from "vitest";

import { getGameFooterHints } from "@/features/Game/components/GameFooter/getGameFooterHints";

describe("getGameFooterHints", () => {
  it("returns field selection hint when history is off", () => {
    const { hints } = getGameFooterHints(9, 3, false, false);
    expect(hints[0]).toBe("Select the number of the field (1-9)");
  });

  it("returns field selection hint when showHistory is undefined", () => {
    const { hints } = getGameFooterHints(9, 3, false);
    expect(hints[0]).toBe("Select the number of the field (1-9)");
  });

  it("does not include history toggle hint when showHistory is false", () => {
    const { hints } = getGameFooterHints(9, 3, false, false);
    expect(hints).not.toContainEqual(expect.stringContaining("history"));
  });

  it("includes history toggle hint when showHistory is true and there are earlier moves", () => {
    const { hints } = getGameFooterHints(9, 3, false, true);
    expect(hints).toContainEqual("h Show history");
  });

  it("does not include history toggle hint when only the start is recorded", () => {
    const { hints } = getGameFooterHints(9, 1, false, true);
    expect(hints).not.toContainEqual(expect.stringContaining("history"));
  });

  it("shows Hide history when historyMode is on and showHistory is true", () => {
    const { hints } = getGameFooterHints(9, 3, true, true);
    expect(hints).toContainEqual("h Hide history");
  });

  it("shows history select hint when historyMode is on and showHistory is true", () => {
    const { hints } = getGameFooterHints(9, 6, true, true);
    expect(hints[0]).toBe("Select a move to return to (0-5)");
  });

  it("does not show history select hint when historyMode is on but showHistory is false", () => {
    const { hints } = getGameFooterHints(9, 5, true, false);
    expect(hints[0]).toBe("Select the number of the field (1-9)");
  });

  it.each([25, 49])("numbers the fields of a board with %i cells", (cells) => {
    const { hints } = getGameFooterHints(cells, 1, false, false);
    expect(hints[0]).toBe(`Select the number of the field (1-${cells})`);
  });

  it("always includes exit hint", () => {
    const { hints } = getGameFooterHints(9, 1, false, false);
    expect(hints).toContain("esc Back");
  });

  it("arrowNavHints shows navigate history when in history mode with showHistory", () => {
    const { arrowNavHints } = getGameFooterHints(9, 3, true, true);
    expect(arrowNavHints).toContain("↑↓ Navigate history");
    expect(arrowNavHints).toContain("Enter Select move");
  });

  it("arrowNavHints shows normal navigation when not in history mode", () => {
    const { arrowNavHints } = getGameFooterHints(9, 3, false, true);
    expect(arrowNavHints).toContain("↑↓ Use arrow keys to navigate");
  });

  it("arrowNavHints shows normal navigation when showHistory is false even if historyMode is true", () => {
    const { arrowNavHints } = getGameFooterHints(9, 3, true, false);
    expect(arrowNavHints).toContain("↑↓ Use arrow keys to navigate");
  });

  describe("while watching AI vs AI", () => {
    it("offers no field selection", () => {
      const { hints, arrowNavHints } = getGameFooterHints(9, 3, false, true, false);
      expect(hints).toEqual(["h Show history", "esc Back"]);
      expect(arrowNavHints).toEqual(["h Show history", "esc Back"]);
    });

    it("still lets the user choose a history entry", () => {
      const { hints } = getGameFooterHints(9, 6, true, true, false);
      expect(hints[0]).toBe("Select a move to return to (0-5)");
    });
  });

  it("says that Esc gives up a running ranked game", () => {
    const { hints, arrowNavHints } = getGameFooterHints(25, 1, false, false, true, "esc Give up");
    expect(hints.at(-1)).toBe("esc Give up");
    expect(arrowNavHints.at(-1)).toBe("esc Give up");
  });
});
