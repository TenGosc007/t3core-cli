import { describe, expect, it } from "vitest";

import { MENU_OPTIONS } from "@/features/Menu/constants/menuOptions";
import { ROUTES } from "@/navigation";

describe("MENU_OPTIONS", () => {
  it("has 4 options", () => {
    expect(MENU_OPTIONS.length).toBe(4);
  });

  it("starts a new game on the game mode screen", () => {
    expect(MENU_OPTIONS[0]).toEqual({
      label: "New Game",
      route: ROUTES.gameMode,
    });
  });
});
