import { afterEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// History is enabled in the settings: Ranked must refuse it anyway.
vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: true }),
    save: () => {},
  }),
}));

// The AI answers only when a test says so, with the first free cell.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

/** Home → New Game → Ranked → 5×5 → Master. */
const openRanked5x5Master = async () => {
  app = renderApp("/", { showHistory: true });
  await app.press(KEYS.enter);
  expect(app.frame()).toContain("🎮 Casual");
  expect(app.frame()).toContain("🏆 Ranked");

  await app.press(KEYS.down, KEYS.enter);
  expect(app.frame()).toContain("🏆 Ranked / Board");
  expect(app.frame()).not.toContain("Classic: three in a row");

  // 7×7 is preselected; 5×5 is above it.
  await app.press(KEYS.up, KEYS.enter);
  expect(app.frame()).toContain("🏆 Ranked / 5×5 / Level");

  await app.press(KEYS.down, KEYS.enter);
  await controlledAI.waitForUserTurn();
};

/** Places the user's move on the selected cell and lets the AI answer. */
const playAndAnswer = async (...keys: string[]) => {
  await app.press(...keys, KEYS.enter);
  // On a loaded test run the AI's request can come a moment later.
  await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
  controlledAI.respond();
  await flush();
};

describe("a ranked game", () => {
  it("is set up through the game type, the board and the level", async () => {
    await openRanked5x5Master();

    expect(app.frame()).toContain("🏆 Ranked · 5×5 · 👑 Master");
    expect(app.frame()).toContain("esc Give up");
    expect(controlledAI.latestSnapshot()).toMatchObject({
      variant: { id: "four-in-row-5x5" },
      humanSymbol: "O",
      settings: { undo: false, pause: false, timing: true },
    });
  });

  it("marks the AI's latest move between ‹ ›", async () => {
    await openRanked5x5Master();
    await playAndAnswer();
    // The AI answers in the first free cell.
    expect(app.frame()).toContain("│‹ X›│");

    await playAndAnswer(KEYS.right);
    expect(app.frame()).toContain("│  X │‹ X›│");
  });

  it("refuses move history, even when the setting is on", async () => {
    await openRanked5x5Master();
    await playAndAnswer();

    await app.press("h");

    expect(app.frame()).toContain("History is not available in Ranked");
    expect(app.frame()).not.toContain("h Show history");
  });

  it("asks before giving up, and keeps playing on N", async () => {
    await openRanked5x5Master();

    // Ink waits briefly after a lone Esc byte before it reports the key.
    await app.press(KEYS.escape);
    await vi.waitFor(() => expect(app.frame()).toContain("Give up this game?"));

    // Enter answers nothing while the question is open: no move is placed.
    await app.press(KEYS.enter);
    expect(controlledAI.latestSnapshot()?.movesCount).toBe(0);
    expect(app.frame()).toContain("Give up this game?");

    await app.press("n");
    expect(app.frame()).not.toContain("Give up this game?");
    expect(app.frame()).toContain("🏆 Ranked · 5×5 · 👑 Master");
  });

  it("leaves and disposes the game when the user gives up", async () => {
    await openRanked5x5Master();
    await playAndAnswer();

    await app.press("q", "y");

    // A loaded test run can take a moment longer to draw the level screen.
    await vi.waitFor(() => expect(app.frame()).toContain("Stronger than hard"));
    await vi.waitFor(() =>
      expect(controlledAI.latestSnapshot()?.phase).toBe("disposed"),
    );
  });

  it("goes back without a question once a game without a score has ended", async () => {
    await openRanked5x5Master();
    // The cursor starts in the center of row 3; the AI fills row 1.
    await playAndAnswer();
    await playAndAnswer(KEYS.down);
    await playAndAnswer(KEYS.down);
    await playAndAnswer(KEYS.right);
    await vi.waitFor(() => expect(app.frame()).toContain("You (O) lose"));

    await app.press("q");

    await vi.waitFor(() => expect(app.frame()).toContain("Stronger than hard"));
  });
});

describe("giving up a ranked game with typed input", () => {
  it("asks on q, ignores typed moves meanwhile and leaves on y", async () => {
    // Ranked 7×7 Challenger, with field numbers instead of arrow keys.
    app = renderApp("/level");
    useSettingsStore.setState({ arrowNav: false });
    await app.press("1", KEYS.enter);
    expect(app.frame()).toContain("Select the number of the field (1-49)");
    await controlledAI.waitForUserTurn();

    await app.press("q");
    expect(app.frame()).toContain("Give up this game?");
    await app.press("1", "3", KEYS.enter);
    expect(controlledAI.latestSnapshot()?.movesCount).toBe(0);

    await app.press("n");
    await app.press("1", "3", KEYS.enter);
    controlledAI.respond();
    await flush();
    expect(controlledAI.latestSnapshot()?.movesCount).toBe(2);

    await app.press("q", "y");
    expect(app.frame()).toContain("Stronger than hard");
    expect(controlledAI.latestSnapshot()?.phase).toBe("disposed");
  });
});
