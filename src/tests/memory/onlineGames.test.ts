import { afterEach, expect, it, vi } from "vitest";

import { controlledAI } from "../helpers/controlledAI";
import { countRetained } from "../helpers/memory";
import { onlineApp } from "../helpers/onlineApp";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/network/mqttTransport", () => ({
  createMqttTransport: () => onlineApp.openTransport,
}));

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

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

it("online games the player has left are collected and their rooms closed", async () => {
  onlineApp.reset();
  app = renderApp("/room");
  for (let game = 0; game < 5; game += 1) {
    await app.showing("Waiting for the opponent…");
    const friend = onlineApp.joinAsFriend();
    await app.showing(/You:\s+O/);
    await app.press(KEYS.enter);
    await app.showing(/Opponent:\s+X/);
    await app.press("q", "y");
    await app.showing("you gave up");
    await app.press("q");
    await app.showing("Who Starts");
    await vi.waitFor(() => expect(onlineApp.line?.isClosed()).toBe(true));
    await friend.close();
    await app.press(KEYS.enter);
  }

  expect(controlledAI.sessions().length).toBeGreaterThanOrEqual(15);
  expect(await countRetained(controlledAI.sessions())).toBe(0);
});
