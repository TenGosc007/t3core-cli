import { afterEach, describe, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

// A game is opened at the end; its AI never has to answer.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

const waitForFrame = (text: string) => vi.waitFor(() => expect(app.frame()).toContain(text));

describe("the setup breadcrumb", () => {
  it("shows each choice made so far, and the game shows them all", async () => {
    app = renderApp("/");
    await app.press(KEYS.enter);
    await waitForFrame("● Game Type");

    await app.press(KEYS.enter);
    await waitForFrame("🎮 Casual / Game Mode");
    await app.press(KEYS.down, KEYS.enter);
    await waitForFrame("🎮 Casual / Player vs AI / Board");
    await app.press(KEYS.down, KEYS.down, KEYS.enter);
    await waitForFrame("🎮 Casual / Player vs AI / 7×7 / Difficulty");
    await app.press(KEYS.up, KEYS.enter);
    await waitForFrame("🎮 Casual / Player vs AI / 7×7 / Easy / Who Starts");

    // Going back shows the shorter breadcrumb again.
    await app.press("q");
    await waitForFrame("🎮 Casual / Player vs AI / 7×7 / Difficulty");
    await app.press(KEYS.enter);
    await waitForFrame("🎮 Casual / Player vs AI / 7×7 / Normal / Who Starts");

    await app.press(KEYS.down, KEYS.enter);
    await waitForFrame("🎮 Casual · Player vs AI · 7×7 · Normal · You play X");
  });

  it("shows the ranked choices", async () => {
    app = renderApp("/game-type");
    await app.press(KEYS.down, KEYS.enter);
    await waitForFrame("🏆 Ranked / Board");
    await app.press(KEYS.down, KEYS.enter);
    await waitForFrame("🏆 Ranked / 15×15 / Level");
  });

  it("keeps the game's choices on one line until the game info is shown", async () => {
    // Player vs Player on 3×3; the 3×3 board fits in 30 columns, the choices do not.
    app = renderApp("/game", { columns: 30 });
    await waitForFrame("…");
    const infoLine = () => app.frame().split("\n").find((line) => line.includes("🎮 Casual"));
    expect(infoLine()).toContain("…");
    expect(app.frame()).not.toContain("3×3");

    await app.press("i");

    await waitForFrame("3×3");
    expect(app.frame()).toContain("Player vs");
    expect(infoLine()).not.toContain("…");

    await app.press("i");
    await vi.waitFor(() => expect(infoLine()).toContain("…"));
    expect(app.frame()).not.toContain("3×3");
  });
});

