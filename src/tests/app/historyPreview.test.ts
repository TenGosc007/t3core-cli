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
  app.frame().split("\n").filter((line) => /│[ [].[ \]]│[ [].[ \]]│/.test(line))[1]?.replace(/\s/g, "");

// History previews replay the moves of the selected position on demand.
describe("history preview", () => {
  it("shows earlier positions with the arrow keys and the game again at the end", async () => {
    // --screen=game opens PvP on 3×3 with the cursor on the center cell:
    // O takes the center, X the cell to its right, then h opens the history.
    app = renderApp("/game", { showHistory: true });
    await app.press(KEYS.enter, KEYS.right, KEYS.enter, "h");
    expect(middleRow()).toContain("│·│O│[X]│");

    await app.press(KEYS.up);
    await app.showing("❯ Move 1");
    expect(middleRow()).toContain("│·│O│[·]│");

    await app.press(KEYS.up);
    await app.showing("❯ Start");
    expect(middleRow()).toContain("│·│·│[·]│");

    await app.press(KEYS.down, KEYS.down);
    expect(middleRow()).toContain("│·│O│[X]│");
  });

  it("names the player to move in the previewed position, also after the game", async () => {
    app = renderApp("/game", { showHistory: true });
    await app.press(KEYS.enter, KEYS.right, KEYS.enter, "h");
    await app.showing("Player: O");
    await app.press(KEYS.up);
    await app.showing("Player: X");
    await app.press("h");
    await app.showing("Player: O");

    // O wins the middle column.
    for (const keys of [[KEYS.left, KEYS.up], [KEYS.right], [KEYS.left, KEYS.down, KEYS.down]]) {
      await app.press(...keys, KEYS.enter);
    }
    await app.showing("Game over");
    await app.press("h", KEYS.up);
    await app.showing("Player: O");
    expect(app.frame()).not.toContain("Game over");
  });

  it("scrolls a long history and keeps its height", async () => {
    // A 5×5 PvP game: 9 moves from the center down, without four in a row.
    app = renderApp("/game-mode", { showHistory: true });
    await app.press(KEYS.enter, KEYS.down, KEYS.enter);
    await app.showing("5×5");
    // The first Enter starts the game, the second one takes the center.
    await app.press(KEYS.enter, KEYS.enter);
    for (const key of [KEYS.right, KEYS.right, KEYS.down, KEYS.right, KEYS.right]) {
      await app.press(key, KEYS.enter);
    }
    for (const key of [KEYS.down, KEYS.right, KEYS.right]) {
      await app.press(key, KEYS.enter);
    }
    await app.press("h");
    await app.showing("❯ Move 9 (current)");
    expect(app.frame()).toContain("↑ 3 more");
    expect(app.frame()).not.toContain("Move 2");
    const height = app.frame().split("\n").length;

    await app.press(...Array.from({ length: 9 }, () => KEYS.up));
    await app.showing("❯ Start");
    expect(app.frame()).toContain("↓ 3 more");
    expect(app.frame()).not.toContain("Move 7");
    expect(app.frame().split("\n")).toHaveLength(height);

    // From the first entry, up wraps around to the current position.
    await app.press(KEYS.up);
    await app.showing("❯ Move 9 (current)");
  });
});
