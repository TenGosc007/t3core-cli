import { afterEach, describe, expect, it, vi } from "vitest";

import { PLAY_AGAIN_LOCK_MS, SUMMARY_DELAY_MS } from "@/features/Records/constants/recordsConstants";
import { MAX_RECORDS } from "@/services/rankings";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { makeRecord, memoryRankings } from "../helpers/memoryRankings";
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

// The play-again gate reads this clock; the tests move it.
const clock = vi.hoisted(() => ({ time: 0 }));
vi.mock("@/features/Records/utils/clock", () => ({ now: () => clock.time }));

const CATEGORY = "four-in-row-5x5/master-v1";

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
  vi.useRealTimers();
  clock.time = 0;
});

/** Ranked 5×5 Master, from the level screen, with the summary delay faked. */
const openRanked5x5Master = async (options: Parameters<typeof renderApp>[1] = {}) => {
  fakeGameTimers();
  app = renderApp("/level", options);
  // The level screen assumes 7×7; go back to the board screen for 5×5.
  await app.press("q");
  await vi.waitFor(() => expect(app.frame()).toContain("🏆 Ranked / Board"));
  await app.press(KEYS.up, KEYS.enter, KEYS.down, KEYS.enter);
  expect(app.frame()).toContain("🏆 Ranked · 5×5 · 👑 Master");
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

/** The user completes row 3 while the AI fills row 1. */
const win = async () => {
  await playAndAnswer();
  await playAndAnswer(KEYS.right);
  await playAndAnswer(KEYS.right);
  await app.press(KEYS.left, KEYS.left, KEYS.left, KEYS.enter);
  expect(app.frame()).toContain("You (O) win!");
};

/** The AI completes row 1 while the user scatters moves. */
const lose = async () => {
  await playAndAnswer();
  await playAndAnswer(KEYS.down);
  await playAndAnswer(KEYS.down);
  await playAndAnswer(KEYS.right);
  expect(app.frame()).toContain("You (O) lose");
};

const showSummary = async () => {
  vi.advanceTimersByTime(SUMMARY_DELAY_MS);
  await flush();
};

/** Esc arrives only after Ink's short wait for a longer escape sequence. */
const pressEscape = async (until: () => void) => {
  await app.press(KEYS.escape);
  await vi.waitFor(until);
};

const movesCount = () => controlledAI.latestSnapshot()?.movesCount;

describe("after a ranked game", () => {
  it("replaces the board with the summary only after the delay", async () => {
    await openRanked5x5Master();
    await win();

    vi.advanceTimersByTime(SUMMARY_DELAY_MS - 1);
    await flush();
    expect(app.frame()).toContain("Game over");
    expect(app.frame()).not.toContain("Your time");

    vi.advanceTimersByTime(1);
    await flush();
    expect(app.frame()).toContain("[ Summary ]");
    expect(app.frame()).toContain("Ranked · 5×5 · 👑 Master");
    expect(app.frame()).toContain("New record! 🏆");
    expect(app.frame()).toContain("you 4 · AI 3");
    expect(app.frame()).toContain("7 / 25 (28 %)");
    expect(app.frame()).toContain("New #1! Name:");
    // The result line stays under the summary.
    expect(app.frame()).toContain("You (O) win!");
  });

  it("saves a named record and shows it highlighted in the records", async () => {
    await openRanked5x5Master({
      rankings: { lastName: "", tables: { [CATEGORY]: [makeRecord(10, { name: "Older" })] } },
    });
    await win();
    await showSummary();

    await app.press("O", "l", "a", KEYS.enter);

    expect(app.frame()).toContain("[ Records ]");
    expect(app.frame()).toMatch(/▶ 1\.\s+Ola/);
    expect(app.frame()).toContain("Older");
    expect(memoryRankings.saved()).toMatchObject({
      lastName: "Ola",
      tables: { [CATEGORY]: [{ name: "Ola" }, { name: "Older" }] },
    });
    const [saved] = memoryRankings.saved().tables[CATEGORY] ?? [];
    expect(Number.isInteger(saved?.playerTimeMs)).toBe(true);
    expect(Number.isInteger(saved?.gameTimeMs)).toBe(true);

    // The Enter that saved the name does not play again, nor does the next one.
    await app.press(KEYS.enter);
    expect(app.frame()).toContain("[ Records ]");
    expect(movesCount()).toBe(7);
  });

  it("offers the last name again and saves an empty one as Player", async () => {
    await openRanked5x5Master({ rankings: { lastName: "Ola", tables: {} } });
    await win();
    await showSummary();
    expect(app.frame()).toContain("Name: Ola");

    await app.press("\u007F", "\u007F", "\u007F", KEYS.enter);

    expect(memoryRankings.saved().tables[CATEGORY]?.[0]?.name).toBe("Player");
  });

  it("types q, h, i and space into the name instead of acting on them", async () => {
    await openRanked5x5Master();
    await win();
    await showSummary();

    await app.press("q", "h", "i", " ", "x");

    expect(app.frame()).toContain("Name: qhi x");
    expect(app.frame()).toContain("[ Summary ]");
    expect(app.frame()).not.toContain("Press \"i\" to hide game info");
    expect(movesCount()).toBe(7);
  });

  it("skips the record on Esc, stays on the summary and then leaves on q", async () => {
    await openRanked5x5Master();
    await win();
    await showSummary();

    await pressEscape(() => expect(app.frame()).not.toContain("Name:"));

    expect(app.frame()).toContain("[ Summary ]");
    expect(memoryRankings.writes()).toBe(0);

    await app.press("q");
    expect(app.frame()).toContain("Stronger than hard");
  });

  it("keeps the screen on q until a top-10 result is named or skipped", async () => {
    await openRanked5x5Master();
    await win();
    expect(app.frame()).toContain("Top 10! Name your record in the summary");
    expect(app.frame()).not.toContain("q: back");

    await app.press("q");
    expect(app.frame()).toContain("You (O) win!");

    await showSummary();
    expect(app.frame()).toContain("New #1! Name:");
    expect(app.frame()).toContain("Enter: save the record · Esc: skip");
  });

  it("switches views with the arrows only after the summary and not during the prompt", async () => {
    await openRanked5x5Master();
    await win();

    await app.press(KEYS.right);
    expect(app.frame()).not.toContain("Records");

    await showSummary();
    await app.press("a", KEYS.right, KEYS.left, "b");
    expect(app.frame()).toContain("Name: ba");
    expect(app.frame()).toContain("[ Summary ]");

    await pressEscape(() => expect(app.frame()).not.toContain("Name:"));
    await app.press(KEYS.right);
    expect(app.frame()).toContain("[ Records ]");
    expect(app.frame()).toContain("No records yet");

    await app.press(KEYS.left, KEYS.left, KEYS.left);
    expect(app.frame()).toContain("[ Board ]");
    expect(app.frame()).toContain("┌────┬");
  });

  it("switches views with numbers or arrows with typed input", async () => {
    await openRanked5x5Master();
    useSettingsStore.setState({ arrowNav: false });
    for (const field of ["13", "14", "15", "12"]) {
      await app.press(...field, KEYS.enter);
      controlledAI.respond();
      await flush();
    }
    expect(app.frame()).toContain("You (O) win!");
    await showSummary();
    expect(app.frame()).toContain("1 Board · [ 2 Summary ] · 3 Records");

    // While the name prompt is open, numbers go into the name.
    await app.press("3");
    expect(app.frame()).toContain("Name: 3");
    expect(app.frame()).toContain("[ 2 Summary ]");
    await pressEscape(() => expect(app.frame()).not.toContain("Name:"));
    expect(app.frame()).toContain("1 Board · 2 Summary · 3 Records");

    // Without arrow keys, the numbers switch views.
    await app.press("3");
    expect(app.frame()).toContain("[ 3 Records ]");
    await app.press("1");
    expect(app.frame()).toContain("[ 1 Board ]");
    await app.press("2");
    expect(app.frame()).toContain("[ 2 Summary ]");

    // The arrows still work where the terminal has them.
    await app.press(KEYS.left);
    expect(app.frame()).toContain("[ 1 Board ]");
  });

  it("leaves after a loss on q at once, with no score", async () => {
    await openRanked5x5Master();
    await lose();
    await showSummary();
    expect(app.frame()).toContain("No score: only wins count");
    expect(app.frame()).not.toContain("Name:");

    await app.press("q");

    expect(app.frame()).toContain("Stronger than hard");
  });

  it("plays again only on a fresh Enter after the lock", async () => {
    await openRanked5x5Master();
    await lose();

    // Spamming Enter from the end of the game through the summary and the lock.
    await app.press(KEYS.enter);
    await showSummary();
    clock.time = 2600;
    await app.press(KEYS.enter);
    vi.advanceTimersByTime(PLAY_AGAIN_LOCK_MS);
    await flush();
    clock.time = 2900;
    await app.press(KEYS.enter);
    clock.time = 3200;
    await app.press(KEYS.enter);
    expect(movesCount()).toBe(8);

    // A single press after a quiet moment.
    clock.time = 3700;
    await app.press(KEYS.enter);

    expect(movesCount()).toBe(0);
    expect(app.frame()).not.toContain("[ Summary ]");
    expect(app.frame()).toContain("You:");
  });
});

describe("whether a ranked win asks for a name", () => {
  const fullTable = (lowest: number) =>
    Array.from({ length: MAX_RECORDS }, (_, i) => makeRecord(lowest + (MAX_RECORDS - 1 - i)));

  it("does not ask when the table is full of better scores", async () => {
    await openRanked5x5Master({
      rankings: { lastName: "", tables: { [CATEGORY]: fullTable(1001) } },
    });
    await win();
    await showSummary();

    expect(app.frame()).toMatch(/not in the top 10 \(10th: 1001\)/);
    expect(app.frame()).not.toContain("Name:");

    await app.press("q");
    expect(app.frame()).toContain("Stronger than hard");
  });

  it("asks when the score passes the 10th place", async () => {
    await openRanked5x5Master({
      rankings: { lastName: "", tables: { [CATEGORY]: fullTable(1) } },
    });
    await win();
    await showSummary();

    expect(app.frame()).toContain("New #1! Name:");
  });
});
