import { afterEach, describe, expect, it, vi } from "vitest";

import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: true }),
    save: () => {},
  }),
}));

let app: RenderedApp;

afterEach(() => app.unmount());

const { up, down, left, right, enter } = KEYS;

/** Opens Player vs Player on 3×3 Vanishing, with the cursor in the center. */
const openGame = async () => {
  app = renderApp("/game-mode", { showHistory: true });
  await app.press(enter, down, down, down, down, down, enter);
  await app.showing("3×3 Vanishing");
};

// O: 5, 4, 9 and X: 6, 1, 2, so 5 and 6 vanish next.
const FILL_HANDS = [
  enter, // O on 5
  right, enter, // X on 6
  left, left, enter, // O on 4
  up, enter, // X on 1
  down, down, right, right, enter, // O on 9
  up, up, left, enter, // X on 2
];

describe("a game with vanishing symbols", () => {
  it("marks the next symbols to vanish and removes the oldest one", async () => {
    await openGame();
    expect(app.frame()).not.toMatch(/\([OX]\)/);

    await app.press(...FILL_HANDS);
    expect(app.frame()).toMatch(/│ O │\(O\)│\(X\)│/);

    await app.press(right, enter); // O on 3; its symbol on 5 vanishes.
    expect(app.frame()).toMatch(/│\(O\)│ · │\(X\)│/);
  });

  it("explains why the vanishing symbol's own field is taken", async () => {
    await openGame();
    await app.press(...FILL_HANDS, down, enter);
    expect(app.frame()).toContain("This field is taken until your move ends");
  });

  it("marks the symbols that vanished next in a history preview", async () => {
    await openGame();
    await app.press(...FILL_HANDS, "h", up);
    // After five moves only O has as many symbols as it may keep.
    await app.showing("❯ Move 5");
    expect(app.frame()).toContain("(O)");
    expect(app.frame()).not.toContain("(X)");
  });
});
