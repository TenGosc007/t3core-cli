import { afterEach, describe, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

// The AI answers only when a test says so, with the first free cell.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

/** A turn clock such as `0:12`. */
const CLOCK = /\b\d+:\d\d\b/;

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

/** Ranked 7×7 Challenger, from the level screen. */
const openRanked = async () => {
  app = renderApp("/level");
  await app.press(KEYS.enter);
  await controlledAI.waitForUserTurn();
};

// These tests wait for the real clock: t3core times turns with
// performance.now(), which renderApp needs real. renderBudget.test.ts checks
// that a tick redraws once.
describe("the turn clock", () => {
  it("times the user's turn in a ranked game", async () => {
    await openRanked();
    await app.showing(/You:\s+O\s+0:00/);
    await app.showing(/You:\s+O\s+0:01/);
  });

  it("starts the AI's turn with its thinking indicator, then the user's next turn at 0:00", async () => {
    await openRanked();
    await app.showing(/You:\s+O\s+0:01/);

    await app.press(KEYS.enter);
    await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
    await app.showing(/AI:\s+X\s+\S\s+0:00/);

    controlledAI.respond();
    await app.showing(/You:\s+O\s+0:00/);
  });

  it("hides unless the window is taller than the game screen, and returns when it grows", async () => {
    await openRanked();
    await app.showing(/You:\s+O\s+0:00/);
    const height = app.frame().replace(/\n+$/, "").split("\n").length;

    // Exactly as tall as the frame: Ink may clear it on every redraw.
    await app.resize(100, height);
    await vi.waitFor(() => expect(app.frame()).not.toMatch(CLOCK), { timeout: 2000 });

    // Hidden, the clock redraws nothing.
    const before = app.commits();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await flush();
    expect(app.commits()).toBe(before);

    await app.resize(100, height + 1);
    await app.showing(/You:\s+O\s+0:0\d/);
  });

  it("disappears when the game ends", async () => {
    // A loss: the AI completes a row first.
    await openRanked();
    for (const key of ["", KEYS.down, KEYS.down, KEYS.down, KEYS.right]) {
      await app.press(...(key ? [key] : []), KEYS.enter);
      controlledAI.respond();
      await flush();
    }
    await app.showing("You (O) lose");

    expect(app.frame()).toContain("Game over");
    expect(app.frame()).not.toMatch(CLOCK);
  });

  it("is not shown in a casual game against the AI", async () => {
    // Who starts → "You".
    app = renderApp("/first-player");
    await app.press(KEYS.enter);
    await app.showing(/You:\s+O/);

    expect(app.frame()).not.toMatch(CLOCK);
  });

  it("is not shown in Player vs Player", async () => {
    app = renderApp("/game");
    await app.showing(/Player:\s+O/);

    expect(app.frame()).not.toMatch(CLOCK);
  });
});
