import { afterEach, describe, expect, it, vi } from "vitest";

import { PLAY_AGAIN_LOCK_MS, SUMMARY_DELAY_MS } from "@/features/Records/constants/recordsConstants";

import { controlledAI } from "../helpers/controlledAI";
import { fakeGameTimers, flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// Every React commit makes Ink redraw the whole frame, so each action has a
// budget of commits. A change that renders more must raise the budget here
// and say in the pull request which action redraws more often.
const BUDGET = {
  openScreen: 1,
  openGame: 2, // The screen, then the started game.
  moveCursor: 1,
  playMove: 1,
  rejectMove: 1, // The error message.
  playMoveAfterError: 2, // The move, then the cleared message.
  toggleSetting: 1,
  humanMoveAgainstAI: 1, // The move and the AI's turn are one snapshot.
  fastAIReply: 1, // Before the thinking indicator appears.
  clockTick: 1, // The turn clock of a ranked game, once a second.
  aiVsAiMove: 2, // The AI's turn, then its move.
  summaryAppears: 1, // The summary replaces the board after a ranked game.
  playAgainUnlocks: 1, // The play-again hint brightens.
} as const;

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

/** Commits made by `action`, once its renders have settled. */
const commitsOf = async (action: () => unknown) => {
  await flush();
  const before = app.commits();
  await action();
  await flush();
  return app.commits() - before;
};

const waitForAIRequest = () =>
  vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1), { timeout: 2000 });

afterEach(() => {
  app.unmount();
  controlledAI.reset();
  vi.useRealTimers();
});

describe("render budget", () => {
  it("opens a screen and toggles a setting", async () => {
    app = renderApp("/");
    expect(await commitsOf(() => app.press(KEYS.down, KEYS.enter))).toBeLessThanOrEqual(
      1 + BUDGET.openScreen, // The menu cursor, then Settings.
    );
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.toggleSetting);
  });

  it("plays Player vs Player", async () => {
    app = renderApp("/game-mode");
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.openScreen);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.openGame);
    expect(await commitsOf(() => app.press(KEYS.right))).toBeLessThanOrEqual(BUDGET.moveCursor);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.playMove);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.rejectMove);
    expect(app.frame()).toContain("already selected");
    expect(await commitsOf(() => app.press(KEYS.left))).toBeLessThanOrEqual(BUDGET.moveCursor);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.playMoveAfterError);
    expect(app.frame()).not.toContain("already selected");
  });

  it("moves the cursor to the next small board in the same redraw", async () => {
    app = renderApp("/game-mode");
    await app.press(KEYS.enter, KEYS.down, KEYS.down, KEYS.down, KEYS.down, KEYS.enter);
    await app.showing("9×9 Ultimate");
    await controlledAI.waitForUserTurn();
    await app.press(KEYS.up);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.playMove);
    expect(app.frame()).toContain("║ · │[·]│ · ║");
  });

  it("plays against the AI", async () => {
    // Who starts → "You".
    app = renderApp("/first-player");
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.openGame);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.humanMoveAgainstAI);
    expect(controlledAI.pendingCount()).toBe(1);
    expect(await commitsOf(() => controlledAI.respond())).toBeLessThanOrEqual(BUDGET.fastAIReply);
  });

  it("plays a ranked game, whose turn clock redraws once a second", async () => {
    // Ranked 7×7 Challenger.
    app = renderApp("/level");
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.openGame);
    await app.showing(/You:\s+O\s+0:00/);
    // Waits on the real clock, which t3core times turns with.
    expect(await commitsOf(() => app.showing(/You:\s+O\s+0:01/))).toBeLessThanOrEqual(
      BUDGET.clockTick,
    );
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.humanMoveAgainstAI);
    expect(controlledAI.pendingCount()).toBe(1);
    expect(await commitsOf(() => controlledAI.respond())).toBeLessThanOrEqual(BUDGET.fastAIReply);
  });

  it("watches AI vs AI", async () => {
    fakeGameTimers();
    // Difficulty after Game mode → AI vs AI → 3×3.
    app = renderApp("/game-mode");
    await app.press(KEYS.down, KEYS.down, KEYS.enter, KEYS.enter);
    expect(await commitsOf(() => app.press(KEYS.enter))).toBeLessThanOrEqual(BUDGET.openGame);
    for (let move = 0; move < 3; move++) {
      expect(
        await commitsOf(async () => {
          await waitForAIRequest();
          controlledAI.respond();
        }),
      ).toBeLessThanOrEqual(BUDGET.aiVsAiMove);
    }
  });

  it("shows the summary of a ranked game", async () => {
    fakeGameTimers();
    // Ranked 7×7 Challenger; a loss, so no name prompt opens.
    app = renderApp("/level");
    await app.press(KEYS.enter);
    for (const key of ["", KEYS.down, KEYS.down, KEYS.down, KEYS.right]) {
      await app.press(...(key ? [key] : []), KEYS.enter);
      controlledAI.respond();
      await flush();
    }
    expect(app.frame()).toContain("You (O) lose");

    expect(
      await commitsOf(() => vi.advanceTimersByTime(SUMMARY_DELAY_MS)),
    ).toBeLessThanOrEqual(BUDGET.summaryAppears);
    expect(app.frame()).toContain("[ Summary ]");
    expect(
      await commitsOf(() => vi.advanceTimersByTime(PLAY_AGAIN_LOCK_MS)),
    ).toBeLessThanOrEqual(BUDGET.playAgainUnlocks);
    // Nothing renders while the summary stays on screen.
    expect(await commitsOf(() => vi.advanceTimersByTime(60_000))).toBe(0);
  });
});
