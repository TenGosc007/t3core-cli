import { afterEach, describe, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

// Games use the controlled engine, which t3core reports as an external
// engine named by its provider ID. Its AI never has to answer here.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

const waitForFrame = (text: string) => vi.waitFor(() => expect(app.frame()).toContain(text));

describe("the game info", () => {
  it("names the AI engine, with the provider of an external one", async () => {
    app = renderApp("/game-mode");
    await app.press(KEYS.down, KEYS.enter);
    await waitForFrame("/ Board");
    await app.press(KEYS.enter);
    await waitForFrame("/ Difficulty");
    await app.press(KEYS.enter);
    await waitForFrame("/ Who Starts");
    await app.press(KEYS.enter);
    await waitForFrame("You: O");
    expect(app.frame()).not.toContain("AI engine");

    await app.press("i");
    await waitForFrame('AI engine: external engine "controlled"');

    await app.press("i");
    await vi.waitFor(() => expect(app.frame()).not.toContain("AI engine"));
  });

  it("names no engine in a game between two people", async () => {
    app = renderApp("/game");
    await waitForFrame('Press "i" to show game info');
    await app.press("i");
    await waitForFrame('Press "i" to hide game info');
    expect(app.frame()).not.toContain("AI engine");
  });
});
