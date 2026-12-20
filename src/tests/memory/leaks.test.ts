import { afterEach, describe, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { countRetained } from "../helpers/memory";
import { fakeGameTimers, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// Games that the player has left must become garbage while the app keeps
// running: a long session plays many games. Every t3core session the engine
// adapter creates is tracked with a weak reference; the budget is zero.

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

const GAMES = 10;
let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
  vi.useRealTimers();
});

describe("games the player has left", () => {
  it("are collected after PvP games with moves", async () => {
    // --screen=game opens PvP on 3×3; q returns to the board choice.
    app = renderApp("/game");
    for (let game = 0; game < GAMES; game++) {
      await app.press(KEYS.enter, KEYS.right, KEYS.enter, "q", KEYS.enter);
    }
    await app.press("q");

    expect(controlledAI.sessions()).toHaveLength(GAMES + 1);
    expect(await countRetained(controlledAI.sessions())).toBe(0);
  });

  it("are collected when the player leaves while the AI is thinking", async () => {
    // Who starts → "AI": the AI opens and its answer stays pending.
    app = renderApp("/first-player");
    for (let game = 0; game < GAMES; game++) {
      await app.press(KEYS.down, KEYS.enter);
      expect(controlledAI.pendingCount()).toBe(1);
      await app.press("q");
    }

    expect(controlledAI.sessions()).toHaveLength(GAMES);
    expect(controlledAI.pendingCount()).toBe(0);
    expect(await countRetained(controlledAI.sessions())).toBe(0);
  });

  it("are collected after ranked games given up while the turn clock runs", async () => {
    // The level screen opens Ranked 7×7; Enter starts a Challenger game.
    app = renderApp("/level");
    for (let game = 0; game < GAMES; game++) {
      await app.press(KEYS.enter);
      // The clock's timer now waits for the next second.
      await app.showing(/You:\s+O\s+0:00/);
      await app.press("q", "y");
      await app.showing("Stronger than hard");
    }

    expect(controlledAI.sessions()).toHaveLength(GAMES);
    expect(await countRetained(controlledAI.sessions())).toBe(0);
  });

  it("are collected when the player leaves AI vs AI between and during moves", async () => {
    fakeGameTimers();
    // Game mode → AI vs AI → 3×3 → Normal.
    app = renderApp("/game-mode");
    await app.press(KEYS.down, KEYS.down, KEYS.enter, KEYS.enter, KEYS.enter);
    // Wait for the first AI request, then leave while it is pending.
    await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
    await app.press("q");
    // Leave the following games during the pause before the first move.
    for (let game = 1; game < GAMES; game++) {
      await app.press(KEYS.enter, "q");
    }
    // Run the deferred disposals, then measure with real timers.
    await vi.advanceTimersByTimeAsync(0);
    vi.useRealTimers();

    expect(controlledAI.sessions()).toHaveLength(GAMES);
    expect(await countRetained(controlledAI.sessions())).toBe(0);
  });
});
