import { afterEach, describe, expect, it, vi } from "vitest";

import { ROUTES } from "@/navigation";

import { flush, type RenderedApp, renderApp } from "../helpers/renderApp";

// The store creates its repository on load; keep the user's settings file untouched.
vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

let app: RenderedApp;

afterEach(() => {
  app.unmount();
});

const HOME = "New Game";

describe("going back from a screen opened with --screen", () => {
  it.each([ROUTES.settings, ROUTES.about, ROUTES.gameType])(
    "returns from %s to home",
    async (screen) => {
      app = renderApp(screen);
      await flush();
      expect(app.frame()).not.toContain(HOME);

      await app.press("q");
      await app.showing(HOME);
    },
  );

  it("walks back through the setup screens to home", async () => {
    app = renderApp(ROUTES.firstPlayer);
    await flush();
    const screens = [app.frame()];
    for (let step = 0; step < 5; step++) {
      await app.press("q");
      screens.push(app.frame());
    }

    expect(screens[0]).toContain("Toss a coin");
    expect(screens[1]).toContain("Easy");
    expect(screens[2]).toContain("Classic: three in a row");
    expect(screens[3]).toContain("Player vs Player");
    expect(screens[4]).toContain("Casual");
    expect(screens[5]).toContain(HOME);
  });

  it("walks back from the level through the ranked setup to home", async () => {
    app = renderApp(ROUTES.level);
    await flush();
    await app.showing("Challenger");
    await app.showing("🏆 Ranked / 7×7 / Level");

    await app.press("q");
    await app.showing("Gomoku");
    expect(app.frame()).not.toContain("Classic: three in a row");

    await app.press("q");
    await app.showing("Ranked");

    await app.press("q");
    await app.showing(HOME);
  });

  it("returns from the game to the board choice of Player vs Player", async () => {
    app = renderApp(ROUTES.game);
    await flush();
    await app.press("q");
    await app.showing("Classic: three in a row");

    await app.press("q");
    await app.showing("Player vs Player");
  });
});
