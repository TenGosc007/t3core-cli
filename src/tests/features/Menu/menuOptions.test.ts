import { describe, expect, it } from "vitest";

import { MENU_OPTIONS } from "@/features/Menu/constants/menuOptions";
import { ROUTES } from "@/navigation";

describe("MENU_OPTIONS", () => {
  it("lists New Game, Records, Settings, About and Exit", () => {
    expect(MENU_OPTIONS.map((option) => option.label)).toEqual([
      "New Game",
      "Records",
      "Settings",
      "About",
      "Exit",
    ]);
  });

  it("opens the records from the second option", () => {
    expect(MENU_OPTIONS[1].route).toBe(ROUTES.records);
  });

  it("starts a new game on the game type screen", () => {
    expect(MENU_OPTIONS[0]).toEqual({
      label: "New Game",
      route: ROUTES.gameType,
    });
  });
});
