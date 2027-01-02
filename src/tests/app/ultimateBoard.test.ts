import { afterEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: true }),
    save: () => {},
  }),
}));

// The AI answers only when a test says so, with the first legal cell.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

const { up, down, left, enter } = KEYS;

/** Opens Player vs Player on 9×9 Ultimate, with the cursor in the center. */
const openPvP = async () => {
  app = renderApp("/game-mode", { showHistory: true });
  await app.press(enter, down, down, down, down, enter);
  await app.showing("Player vs Player · 9×9 Ultimate");
  await controlledAI.waitForUserTurn();
};

/** Opens a game against the AI; `firstPlayer` are the keys on Who Starts. */
const openAgainstAI = async (...firstPlayer: string[]) => {
  app = renderApp("/board", { showHistory: true });
  await app.press(down, down, down, down, enter);
  await app.showing("Difficulty");
  await app.press(enter);
  await app.showing("Who Starts");
  await app.press(...firstPlayer, enter);
  await app.showing("Player vs AI · 9×9 Ultimate");
};

const answerAI = async () => {
  await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
  controlledAI.respond();
};

describe("the small board to play in", () => {
  it("is named, shows its fields, and takes the cursor", async () => {
    await openPvP();
    await app.showing("Player: O · any open board");
    expect(app.frame()).toContain("│ · │ · │ · ║ · │");

    await app.press(enter); // O on 41, the center of the center board.
    await app.showing("Player: X · center board");
    expect(app.frame()).toContain("│   │   │   ║ · │ · │ · ║   │");

    await app.press(up, enter); // X on 32 sends O to the top center board.
    await app.showing("Player: O · top center board");
    expect(app.frame()).toContain("║ · │[·]│ · ║");

    // O on 14 sends X to the center board, whose center is taken.
    await app.press(enter);
    await app.showing("Player: X · center board");
    expect(app.frame()).toContain("║[·]│ X │ · ║");
  });

  it("refuses a field outside it and says why", async () => {
    await openPvP();
    await app.press(enter, up, enter);
    await app.showing("║ · │[·]│ · ║");
    await app.press(left, left, enter);
    await app.showing("This field is not in the top center board");
  });

  it("takes the cursor again after a return from history", async () => {
    await openPvP();
    await app.press(enter, up, enter, enter);
    await app.showing("║[·]│ X │ · ║");

    await app.press("h", up);
    // The preview shows where that position's next move may go.
    await app.showing("Player: O · top center board");
    expect(app.frame()).toContain("│   │   │   ║ · │ · │ · ║   │");
    await app.press(up, up);
    await app.showing("Player: O · any open board");
    expect(app.frame()).toContain("│ · │ · │ · ║ · │ · │ · ║ · │");
    await app.press(down, down);
    await app.showing("❯ Move 2");
    await app.press(enter);
    await app.showing("Player: O · top center board");
    expect(app.frame()).toContain("║ · │[·]│ · ║");
  });

  it("takes the cursor after the AI's reply, not while the AI plays", async () => {
    await openAgainstAI();
    await controlledAI.waitForUserTurn();
    await app.press(left, enter); // O on 40 sends the AI to middle left.
    await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
    expect(app.frame()).toContain("[O]");

    await answerAI(); // X on 28 sends the user to the top left board.
    await app.showing("You: O · top left board");
    expect(app.frame()).toContain("│ · │[·]│ · ║");
  });

  it("takes the cursor after the AI's opening move", async () => {
    await openAgainstAI(down);
    await answerAI(); // O on 1.
    await app.showing("You: X · top left board");
    expect(app.frame()).toContain("│ · │[·]│ · ║");
  });
});

describe("a small board that has ended", () => {
  it("shows its winner in every field and is closed to typed input", async () => {
    await openPvP();
    useSettingsStore.setState({ arrowNav: false });
    // O wins the center board on its top row; X's 17 points back to it.
    for (const field of ["31", "11", "32", "14", "33"]) {
      await app.press(field, enter);
    }
    await app.showing("Player: X · top right board");
    expect(app.frame().match(/║ {2}O │ {2}O │ {2}O ║|║ {2}O │\[ O\]│ {2}O ║/g)).toHaveLength(3);

    await app.press("17", enter);
    await app.showing("Player: O · any open board");
    await app.press("40", enter);
    await app.showing("Field 40 is in a finished board");

    // O's 33, move 5, won the center board; two moves earlier it was open.
    useSettingsStore.setState({ arrowNav: true });
    await app.press("h", up);
    await app.showing("Player: X · top right board");
    expect(app.frame().match(/║ O │ O │ O ║/g)).toHaveLength(3);
    await app.press(up, up);
    await app.showing("❯ Move 3");
    expect(app.frame()).not.toContain("║ O │ O │ O ║");
  });
});
