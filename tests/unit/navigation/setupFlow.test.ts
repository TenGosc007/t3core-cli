import { describe, expect, it } from "vitest";

import {
  getDifficultyTarget,
  getFirstPlayerTarget,
  getModeTarget,
  getSetupBreadcrumbs,
} from "@/navigation/setupFlow";
import { ROUTES } from "@/navigation/types";

describe("setup flow", () => {
  it("starts PvP right after the mode", () => {
    expect(getModeTarget("pvp")).toEqual({
      path: ROUTES.game,
      state: { mode: "pvp" },
    });
  });

  it.each(["ai", "aivsai"] as const)(
    "asks for the difficulty in the %s mode",
    (mode) => {
      expect(getModeTarget(mode)).toEqual({
        path: ROUTES.difficulty,
        state: { mode },
      });
    },
  );

  it("asks who starts against the AI", () => {
    expect(getDifficultyTarget({ mode: "ai" }, "hard")).toEqual({
      path: ROUTES.firstPlayer,
      state: { mode: "ai", difficulty: "hard" },
    });
  });

  it("starts AI vs AI right after the difficulty", () => {
    expect(getDifficultyTarget({ mode: "aivsai" }, "easy")).toEqual({
      path: ROUTES.game,
      state: { mode: "aivsai", difficulty: "easy" },
    });
  });

  it("starts the AI game with the user's symbol", () => {
    expect(
      getFirstPlayerTarget({ mode: "ai", difficulty: "normal" }, "X"),
    ).toEqual({
      path: ROUTES.game,
      state: { mode: "ai", difficulty: "normal", humanSymbol: "X" },
    });
  });
});

describe("getSetupBreadcrumbs", () => {
  it("shows only the first step on the game mode screen", () => {
    expect(getSetupBreadcrumbs(ROUTES.gameMode)).toEqual({
      title: "Game Mode",
      trail: [],
    });
  });

  it("leads to the difficulty through the game mode", () => {
    expect(getSetupBreadcrumbs(ROUTES.difficulty)).toEqual({
      title: "Difficulty",
      trail: ["Game Mode"],
    });
  });

  it("lists every earlier step on the who starts screen", () => {
    expect(getSetupBreadcrumbs(ROUTES.firstPlayer)).toEqual({
      title: "Who Starts",
      trail: ["Game Mode", "Difficulty"],
    });
  });
});
