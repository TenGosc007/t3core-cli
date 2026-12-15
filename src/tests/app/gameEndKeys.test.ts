import { afterEach, describe, expect, it, vi } from "vitest";

import { SUMMARY_DELAY_MS } from "@/features/Records/constants/recordsConstants";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { fakeGameTimers, flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: false, showHistory: true }),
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
  vi.useRealTimers();
});

const waitForFrame = (text: string) => vi.waitFor(() => expect(app.frame()).toContain(text));

/** Types a field number and confirms it. */
const typeField = (field: string) => app.press(...field, KEYS.enter);

/** Player vs Player on 3×3 with typed input, won by O on the top row. */
const winTypedPvP = async () => {
  app = renderApp("/game", { showHistory: true });
  useSettingsStore.setState({ arrowNav: false });
  await waitForFrame("Select the number of the field (1-9)");
  await controlledAI.waitForUserTurn();
  for (const field of ["1", "4", "2", "5", "3"]) await typeField(field);
  await waitForFrame("Player O wins!");
};

describe("h and i after a game with typed input", () => {
  it("open history without Enter and lists the keys", async () => {
    await winTypedPvP();
    expect(app.frame()).toContain("Enter: play again · h: history · i: info · q: back");

    await app.press("h");

    await waitForFrame("Move 5 (current)");
    expect(app.frame()).toContain("Select a move to return to (0-5)");

    // The input is back: a number returns to that position.
    await typeField("0");
    await waitForFrame("Select the number of the field (1-9)");
    expect(controlledAI.latestSnapshot()?.movesCount ?? 0).toBe(0);
  });

  it("close history with h and Enter, as during the game", async () => {
    await winTypedPvP();
    await app.press("h");
    await waitForFrame("Move 5 (current)");

    await app.press("h", KEYS.enter);

    await waitForFrame("Enter: play again");
    expect(app.frame()).not.toContain("Move 5 (current)");
  });

  it("show and hide game info", async () => {
    await winTypedPvP();

    await app.press("i");
    await waitForFrame('Press "i" to hide game info');
    await app.press("i");
    await waitForFrame('Press "i" to show game info');
  });

  it("open history once with arrow keys", async () => {
    await winTypedPvP();
    useSettingsStore.setState({ arrowNav: true });
    await flush();

    await app.press("h");

    await waitForFrame("↑↓ Navigate history");
  });

  it("open history after AI vs AI", async () => {
    fakeGameTimers();
    // Game mode → AI vs AI → 3×3 → the default difficulty.
    app = renderApp("/game-mode", { showHistory: true });
    useSettingsStore.setState({ arrowNav: false });
    await app.press("3", KEYS.enter);
    await waitForFrame("AI vs AI / Board");
    await app.press("1", KEYS.enter);
    await waitForFrame("AI vs AI / 3×3 / Difficulty");
    await app.press("2", KEYS.enter);
    while (controlledAI.latestSnapshot()?.phase !== "finished") {
      await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
      controlledAI.respond();
      await flush();
    }
    await waitForFrame("h: history");

    await app.press("h");

    await waitForFrame("(current)");
  });
});

describe("after a ranked game with typed input", () => {
  it("shows game info on i, and types h and i into the name", async () => {
    fakeGameTimers();
    // Ranked 7×7 Challenger; the user fills row 2 while the AI fills row 1.
    app = renderApp("/level");
    useSettingsStore.setState({ arrowNav: false });
    await app.press("1", KEYS.enter);
    await waitForFrame("Select the number of the field (1-49)");
    await controlledAI.waitForUserTurn();
    for (const field of ["8", "9", "10", "11"]) {
      await typeField(field);
      await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
      controlledAI.respond();
      await flush();
    }
    await typeField("12");
    await waitForFrame("You (O) win!");
    expect(app.frame()).not.toContain("h: history");

    await app.press("i");
    await waitForFrame('Press "i" to hide game info');

    vi.advanceTimersByTime(SUMMARY_DELAY_MS);
    await flush();
    await waitForFrame("Name:");
    await app.press("h", "i");

    await waitForFrame("Name: hi");
    expect(app.frame()).toContain('Press "i" to hide game info');
  });
});
