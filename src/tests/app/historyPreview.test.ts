import { afterEach, describe, expect, it, vi } from "vitest";

import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: true }),
    save: () => {},
  }),
}));

let app: RenderedApp;

afterEach(() => {
  app.unmount();
});

/** The middle row of the 3×3 board in the latest frame, without spaces. */
const middleRow = () =>
  app.frame().split("\n").find((line) => line.includes("│ 4 │"))?.replace(/\s/g, "");

// History previews replay the moves of the selected position on demand.
describe("history preview", () => {
  it("shows earlier positions with the arrow keys and the game again at the end", async () => {
    // --screen=game opens PvP on 3×3 with the cursor on the center cell:
    // O takes the center, X the cell to its right, then h opens the history.
    app = renderApp("/game", { showHistory: true });
    await app.press(KEYS.enter, KEYS.right, KEYS.enter, "h");
    expect(middleRow()).toContain("│4│O│[X]│");

    await app.press(KEYS.up);
    expect(app.frame()).toContain("❯ Move 1");
    expect(middleRow()).toContain("│4│O│[6]│");

    await app.press(KEYS.up);
    expect(app.frame()).toContain("❯ Start");
    expect(middleRow()).toContain("│4│5│[6]│");

    await app.press(KEYS.down, KEYS.down);
    expect(middleRow()).toContain("│4│O│[X]│");
  });
});
