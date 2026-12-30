import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { fakeGameTimers, flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// The AI answers asynchronously and AI vs AI plays on a timer, so its work
// can finish after the player has moved on. The controlled engine answers
// only when a test says so; after the player leaves, nothing may redraw,
// ring the bell or start new AI work.

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: true, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

// A loaded test run can start the game, and so ask the AI, a moment after the
// key was pressed; wait for it instead of expecting it at once.
const waitForAIRequest = () =>
  vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1), { timeout: 2000 });

/** Leaves the game screen and waits until the game is disposed. */
const leaveGame = async () => {
  await app.press("q");
  await vi.waitFor(() => expect(controlledAI.latestSnapshot()?.phase).toBe("disposed"));
};

/** What the player sees and hears, to compare before and after late work. */
const observe = () => ({
  frame: app.frame(),
  commits: app.commits(),
  bells: app.bells(),
});

/** Who starts → "AI": the AI opens and its answer stays pending. */
const openGameWithAIOpening = async () => {
  app = renderApp("/first-player", { sound: true });
  await app.press(KEYS.down, KEYS.enter);
  await waitForAIRequest();
};

/** Opens a game where the user starts, and plays in the center. */
const playFirstMove = async () => {
  await app.press(KEYS.enter);
  await controlledAI.waitForUserTurn();
  await app.press(KEYS.enter);
  await waitForAIRequest();
};

/** Game mode → AI vs AI → 3×3 → Normal. */
const openAIvsAI = async () => {
  app = renderApp("/game-mode", { sound: true });
  await app.press(KEYS.down, KEYS.down, KEYS.enter);
  await app.showing("AI vs AI / Board");
  await app.press(KEYS.enter);
  await app.showing("3×3 / Difficulty");
  await app.press(KEYS.enter);
  await app.showing("AI vs AI · 3×3 · Normal");
  await flush();
};

afterEach(() => {
  app.unmount();
  controlledAI.reset();
  vi.useRealTimers();
});

describe("leaving the game while the AI is thinking", () => {
  it("cancels the AI request", async () => {
    await openGameWithAIOpening();
    await app.press("q");

    await vi.waitFor(() => expect(controlledAI.stats().aborted).toBe(1));
    expect(controlledAI.pendingCount()).toBe(0);
    await app.showing("Who Starts");
  });

  it("ignores an answer that arrives after the player left", async () => {
    // An engine that keeps calculating after its signal aborts.
    controlledAI.setIgnoreAbort(true);
    await openGameWithAIOpening();
    await leaveGame();
    const left = observe();

    controlledAI.respond();
    await flush();

    expect(observe()).toEqual(left);
    expect(controlledAI.latestSnapshot()).toMatchObject({ phase: "disposed", movesCount: 0 });
  });
});

describe("moving while the AI is thinking", () => {
  it("ignores the key without an error and keeps one AI request", async () => {
    // Who starts → "You".
    app = renderApp("/first-player", { sound: true });
    await playFirstMove();
    const bells = app.bells();

    await app.press(KEYS.right, KEYS.enter);

    expect(app.frame()).not.toContain("Field");
    expect(app.bells()).toBe(bells);
    expect(controlledAI.stats().requests).toBe(1);
    controlledAI.respond();
    await flush();
    await app.showing(/\bX\b/);
  });
});

describe("an error shown while the AI is thinking", () => {
  it("disappears when the move completes with the AI reply", async () => {
    // Who starts → "You"; the move waits for the AI reply.
    app = renderApp("/first-player");
    await playFirstMove();
    await app.press("h");
    await app.showing("History is disabled");

    controlledAI.respond();
    await flush();

    expect(app.frame()).not.toContain("History is disabled");
  });
});

describe("leaving AI vs AI", () => {
  beforeEach(() => {
    fakeGameTimers();
  });

  it("starts no AI move after the player leaves during the pause", async () => {
    await openAIvsAI();
    await app.press("q");
    // The screen's deferred disposal; the game is already disposed.
    await vi.advanceTimersByTimeAsync(0);
    await flush();
    const left = observe();

    // Longer than the pause before each AI vs AI move.
    await vi.advanceTimersByTimeAsync(5000);
    await flush();

    expect(controlledAI.stats().requests).toBe(0);
    expect(observe()).toEqual(left);
  });

  it("ignores a move that finishes after the player left", async () => {
    controlledAI.setIgnoreAbort(true);
    await openAIvsAI();
    await waitForAIRequest();
    await leaveGame();
    const left = observe();

    controlledAI.respond();
    await vi.advanceTimersByTimeAsync(5000);
    await flush();

    expect(controlledAI.stats().requests).toBe(1);
    expect(observe()).toEqual(left);
    expect(controlledAI.latestSnapshot()).toMatchObject({ phase: "disposed", movesCount: 0 });
  });
});

describe("giving up a ranked game while the AI is thinking", () => {
  beforeEach(() => {
    fakeGameTimers();
  });

  it("ignores the AI answer that arrives after giving up", async () => {
    // Ranked 7×7 Challenger; the user's first move waits for the AI.
    app = renderApp("/level", { sound: true });
    await playFirstMove();

    // A ranked game cannot pause, so leaving alone would not cancel the
    // request. Giving up disposes the game at once, so the late answer
    // changes nothing.
    await app.press("q", "y");
    const left = observe();
    controlledAI.respond();
    await flush();

    expect(observe()).toEqual(left);
    expect(controlledAI.stats().requests).toBe(1);

    await vi.advanceTimersByTimeAsync(0); // The deferred disposal.
    expect(controlledAI.latestSnapshot()?.phase).toBe("disposed");
    expect(observe()).toEqual(left);
  });
});
