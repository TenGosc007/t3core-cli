import { describe, expect, it } from "vitest";

import { resolveScreen } from "@/navigation/resolveScreen";
import { ROUTES } from "@/navigation/types";

describe("resolveScreen", () => {
  it.each([
    ["home", ROUTES.home],
    ["settings", ROUTES.settings],
    ["game", ROUTES.game],
    ["about", ROUTES.about],
    ["gameMode", ROUTES.gameMode],
  ])("resolves %s", (name, route) => {
    expect(resolveScreen(name)).toBe(route);
  });

  it.each([
    ["Settings", ROUTES.settings],
    ["SETTINGS", ROUTES.settings],
    ["gamemode", ROUTES.gameMode],
    ["game-mode", ROUTES.gameMode],
    ["GAME_MODE", ROUTES.gameMode],
  ])("ignores casing and separators in %s", (name, route) => {
    expect(resolveScreen(name)).toBe(route);
  });

  it.each(["", "unknown", "toString", "__proto__", "constructor"])(
    "falls back to home for %j",
    (name) => {
      expect(resolveScreen(name)).toBe(ROUTES.home);
    },
  );
});
