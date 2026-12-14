import type { RoutePath } from "@/navigation";

import { render } from "ink";
import { PassThrough } from "node:stream";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { App } from "@/App";
import { ROUTES } from "@/navigation";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

// The store creates its repository on load; keep the user's settings file untouched.
vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

// Renders the app as `t3core-cli --screen=<screen>` would, in a fake terminal.
const renderApp = (initialScreen: RoutePath) => {
  useSettingsStore.setState({ beep: false, arrowNav: true, showHistory: false });
  const stdout = Object.assign(new PassThrough(), { columns: 100, rows: 40 });
  const stdin = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode: () => {},
    ref: () => {},
    unref: () => {},
  });
  let frame = "";
  stdout.on("data", (chunk: Buffer) => {
    frame = chunk.toString();
  });
  const instance = render(createElement(App, { initialScreen }), {
    stdout: stdout as unknown as NodeJS.WriteStream,
    stdin: stdin as unknown as NodeJS.ReadStream,
    debug: true,
    patchConsole: false,
  });
  return {
    frame: () => frame,
    press: async (input: string) => {
      stdin.write(input);
      await flush();
    },
    unmount: () => instance.unmount(),
  };
};

// React commits with setImmediate; a few macrotasks let input and renders settle.
const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

let app: ReturnType<typeof renderApp>;

afterEach(() => {
  app.unmount();
});

const HOME = "New Game";

describe("going back from a screen opened with --screen", () => {
  it.each([ROUTES.settings, ROUTES.about, ROUTES.gameMode])(
    "returns from %s to home",
    async (screen) => {
      app = renderApp(screen);
      await flush();
      expect(app.frame()).not.toContain(HOME);

      await app.press("q");
      expect(app.frame()).toContain(HOME);
    },
  );

  it("walks back through the setup screens to home", async () => {
    app = renderApp(ROUTES.firstPlayer);
    await flush();
    const screens = [app.frame()];
    for (let step = 0; step < 4; step++) {
      await app.press("q");
      screens.push(app.frame());
    }

    expect(screens[0]).toContain("Toss a coin");
    expect(screens[1]).toContain("Easy");
    expect(screens[2]).toContain("Classic: three in a row");
    expect(screens[3]).toContain("Player vs Player");
    expect(screens[4]).toContain(HOME);
  });

  it("returns from the game to the board choice of Player vs Player", async () => {
    app = renderApp(ROUTES.game);
    await flush();
    await app.press("q");
    expect(app.frame()).toContain("Classic: three in a row");

    await app.press("q");
    expect(app.frame()).toContain("Player vs Player");
  });
});
