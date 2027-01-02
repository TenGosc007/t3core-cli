import { afterEach, describe, expect, it, vi } from "vitest";

import { SUMMARY_DELAY_MS } from "@/features/Records/constants/recordsConstants";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { memoryRankings } from "../helpers/memoryRankings";
import { fakeGameTimers, flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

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

// Arrow keys need no field numbers, so 15×15 is 67 columns wide, not 97.
const NARROW = 66;
const ENOUGH = 67;

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
  vi.useRealTimers();
});

// A 15×15 board takes longer to draw than other screens; on a loaded test
// run, wait for each screen instead of expecting it after one flush.
const waitForFrame = (text: string) =>
  vi.waitFor(() => expect(app.frame()).toContain(text));

/** Answers the AI's pending request once it has arrived. */
const answerAI = async () => {
  await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
  controlledAI.respond();
  await flush();
};

/** Casual Player vs AI on 15×15, the user first, from the board screen. */
const openCasual15x15 = async () => {
  app = renderApp("/board", { columns: ENOUGH });
  await app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.enter);
  await waitForFrame("Difficulty");
  await app.press(KEYS.enter);
  await waitForFrame("Who Starts");
  await app.press(KEYS.enter);
  await waitForFrame("You: O");
  await controlledAI.waitForUserTurn();
};

/** Ranked 15×15 Challenger, from the level screen. */
const openRanked15x15 = async () => {
  app = renderApp("/level", { columns: ENOUGH });
  await app.press("q");
  await vi.waitFor(() => expect(app.frame()).toContain("🏆 Ranked / Board"));
  await app.press(KEYS.down, KEYS.enter);
  await waitForFrame("🏆 Ranked / 15×15 / Level");
  await app.press(KEYS.enter);
  await waitForFrame("🏆 Ranked · 15×15 · 🔥 Challenger");
  await controlledAI.waitForUserTurn();
};

/** The user completes the middle row while the AI fills the top one. */
const win = async () => {
  for (const key of [null, KEYS.right, KEYS.right, KEYS.right]) {
    await app.press(...(key ? [key] : []), KEYS.enter);
    await answerAI();
  }
  await app.press(KEYS.right, KEYS.enter);
  await waitForFrame("You (O) win!");
};

const playAndAnswer = async () => {
  await app.press(KEYS.enter);
  await answerAI();
};

describe("a board too wide for the terminal", () => {
  it("is refused on the board screen", async () => {
    app = renderApp("/board", { columns: NARROW });

    await app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.enter);

    // The message wraps at 66 columns.
    await app.showing("Terminal too narrow for 15×15: needs 67 columns, has 66.");
    await app.showing("or choose a smaller board.");
    expect(app.frame()).not.toContain("Difficulty");

    // A smaller board still works and clears the message.
    await app.press(KEYS.up, KEYS.enter);
    await app.showing("Difficulty");
  });

  it("needs 97 columns with typed input, whose field numbers take more space", async () => {
    app = renderApp("/board", { columns: 96 });
    useSettingsStore.setState({ arrowNav: false });
    await app.press("4", KEYS.enter);
    await app.showing("Terminal too narrow for 15×15: needs 97 columns, has 96.");

    await app.resize(97);
    await app.press("4", KEYS.enter);
    await app.showing("Difficulty");
  });

  it("fits at exactly 67 columns, frame and all", async () => {
    await openCasual15x15();

    const lines = app.frame().split("\n");
    expect(lines.some((line) => line.includes("┌───┬") && line.includes("───┐"))).toBe(true);
    expect(lines.every((line) => [...line].length <= ENOUGH)).toBe(true);
  });

  it("does not start when the window narrowed before the game screen", async () => {
    app = renderApp("/board", { columns: ENOUGH });
    await app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.enter);
    await waitForFrame("Difficulty");
    await app.press(KEYS.enter);
    await waitForFrame("Who Starts");
    await app.resize(NARROW);

    await app.press(KEYS.enter);
    await waitForFrame("The game cannot start");

    await app.showing("The game cannot start: the terminal is too narrow for 15×15.");
    await app.showing("It needs 67 columns; it has 66.");
    expect(controlledAI.latestSnapshot()?.movesCount).toBe(0);
    expect(controlledAI.stats().requests).toBe(0);
  });
});

describe("9×9 Ultimate in a small terminal", () => {
  const chooseUltimate = () =>
    app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.down, KEYS.enter);

  it("is refused below 43 columns", async () => {
    app = renderApp("/board", { columns: 42 });
    await chooseUltimate();
    await app.showing("Terminal too narrow for 9×9");
    expect(app.frame()).not.toContain("Difficulty");
  });

  it("fits at exactly 43 columns and stops when the window narrows", async () => {
    app = renderApp("/board", { columns: 43 });
    await chooseUltimate();
    await app.showing("Difficulty");
    await app.press(KEYS.enter);
    await app.showing("Who Starts");
    await app.press(KEYS.enter);
    await app.showing("You: O · any open board");
    await controlledAI.waitForUserTurn();
    expect(app.frame().split("\n").every((line) => [...line].length <= 43)).toBe(true);

    await app.resize(42);
    await app.showing("The game was stopped");
    expect(app.frame()).not.toContain("╬");
    expect(controlledAI.latestSnapshot()?.phase).toBe("disposed");
  });
});

describe("a running game in a window that narrows", () => {
  it("stops, keeps the error after widening, and goes back on q", async () => {
    await openCasual15x15();
    await playAndAnswer();
    await app.press(KEYS.right, KEYS.enter);
    await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));

    await app.resize(NARROW);

    await waitForFrame("The game was stopped: the terminal is too narrow for 15×15.");
    await app.showing("It needs 67 columns; it had 66.");
    await app.showing("q / Esc Back");
    expect(controlledAI.latestSnapshot()?.phase).toBe("disposed");
    // No AI move arrives after the stop.
    controlledAI.respond();
    await flush();
    expect(controlledAI.latestSnapshot()?.movesCount).toBe(3);

    await app.resize(120);
    await app.showing("The game was stopped");
    await app.press(KEYS.enter, KEYS.left);
    await app.showing("The game was stopped");

    await app.press("q");
    await waitForFrame("Who Starts");
  });

  it("stops a ranked game without the give-up question and saves nothing", async () => {
    await openRanked15x15();
    await playAndAnswer();

    await app.resize(NARROW);
    await app.showing("The game was stopped");

    await app.press("q");
    expect(app.frame()).not.toContain("Give up this game?");
    await app.showing("Stronger than hard");
    expect(memoryRankings.writes()).toBe(0);
  });

  it("removes its resize listener when the screen closes", async () => {
    app = renderApp("/board", { columns: ENOUGH });
    const onBoardScreen = app.resizeListeners();
    await app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.enter);
    await waitForFrame("Difficulty");
    await app.press(KEYS.enter);
    await waitForFrame("Who Starts");
    await app.press(KEYS.enter);
    await waitForFrame("You: O");

    for (const screen of [
      "🎮 Casual / Player vs AI / 15×15 / Normal / Who Starts",
      "🎮 Casual / Player vs AI / 15×15 / Difficulty",
      "🎮 Casual / Player vs AI / Board",
    ]) {
      await app.press("q");
      await vi.waitFor(() => expect(app.frame()).toContain(screen));
    }

    expect(app.resizeListeners()).toBe(onBoardScreen);
  });
});

describe("a finished game in a window that narrows", () => {
  it("keeps the result and hides only the board until the window widens", async () => {
    fakeGameTimers();
    await openRanked15x15();
    await win();

    await app.resize(NARROW);
    await app.showing("Widen the terminal to 67 columns to see the 15×15 board.");
    await app.showing("You (O) win!");
    expect(app.frame()).not.toContain("The game was stopped");

    vi.advanceTimersByTime(SUMMARY_DELAY_MS);
    await flush();
    await app.showing("New #1! Name:");

    await app.resize(ENOUGH);
    await app.press(KEYS.escape);
    await vi.waitFor(() => expect(app.frame()).not.toContain("Name:"));
    await app.press(KEYS.left);
    await app.showing("[ Board ]");
    await app.showing("┌───┬");
  });

  it("does not start the next game while the window is too narrow", async () => {
    await openCasual15x15();
    await win();

    await app.resize(NARROW);
    await app.press(KEYS.enter);

    await waitForFrame("The game cannot start: the terminal is too narrow for 15×15.");
    expect(controlledAI.latestSnapshot()?.phase).toBe("disposed");
  });
});
