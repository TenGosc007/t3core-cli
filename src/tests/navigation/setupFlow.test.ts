import { describe, expect, it } from "vitest";

import {
  parseBoardRouteState,
  parseDifficultyRouteState,
  parseFirstPlayerRouteState,
  parseGameRouteState,
} from "@/navigation/routeState";
import {
  getBoardTarget,
  getDifficultyTarget,
  getFirstPlayerTarget,
  getInitialEntries,
  getModeTarget,
  getSetupBreadcrumbs,
} from "@/navigation/setupFlow";
import { ROUTES } from "@/navigation/types";

describe("setup flow", () => {
  it.each(["pvp", "ai", "aivsai"] as const)(
    "asks for the board in the %s mode",
    (mode) => {
      expect(getModeTarget(mode)).toEqual({
        path: ROUTES.board,
        state: { mode },
      });
    },
  );

  it("starts PvP right after the board", () => {
    expect(getBoardTarget({ mode: "pvp" }, "four-in-row-5x5")).toEqual({
      path: ROUTES.game,
      state: { mode: "pvp", variant: "four-in-row-5x5" },
    });
  });

  it.each(["ai", "aivsai"] as const)(
    "asks for the difficulty after the board in the %s mode",
    (mode) => {
      expect(getBoardTarget({ mode }, "five-in-row-7x7")).toEqual({
        path: ROUTES.difficulty,
        state: { mode, variant: "five-in-row-7x7" },
      });
    },
  );

  it("asks who starts against the AI", () => {
    expect(
      getDifficultyTarget({ mode: "ai", variant: "classic-3x3" }, "hard"),
    ).toEqual({
      path: ROUTES.firstPlayer,
      state: { mode: "ai", variant: "classic-3x3", difficulty: "hard" },
    });
  });

  it("starts AI vs AI right after the difficulty", () => {
    expect(
      getDifficultyTarget({ mode: "aivsai", variant: "four-in-row-5x5" }, "easy"),
    ).toEqual({
      path: ROUTES.game,
      state: { mode: "aivsai", variant: "four-in-row-5x5", difficulty: "easy" },
    });
  });

  it("starts the AI game with the user's symbol", () => {
    expect(
      getFirstPlayerTarget(
        { mode: "ai", variant: "five-in-row-7x7", difficulty: "normal" },
        "X",
      ),
    ).toEqual({
      path: ROUTES.game,
      state: {
        mode: "ai",
        variant: "five-in-row-7x7",
        difficulty: "normal",
        humanSymbol: "X",
      },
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

  it("leads to the board through the game mode", () => {
    expect(getSetupBreadcrumbs(ROUTES.board)).toEqual({
      title: "Board",
      trail: ["Game Mode"],
    });
  });

  it("leads to the difficulty through the game mode and the board", () => {
    expect(getSetupBreadcrumbs(ROUTES.difficulty)).toEqual({
      title: "Difficulty",
      trail: ["Game Mode", "Board"],
    });
  });

  it("lists every earlier step on the who starts screen", () => {
    expect(getSetupBreadcrumbs(ROUTES.firstPlayer)).toEqual({
      title: "Who Starts",
      trail: ["Game Mode", "Board", "Difficulty"],
    });
  });
});

describe("getInitialEntries", () => {
  it("starts at home without history", () => {
    expect(getInitialEntries(ROUTES.home)).toEqual([{ pathname: ROUTES.home }]);
  });

  it.each([ROUTES.settings, ROUTES.about, ROUTES.gameMode])(
    "goes back from %s to home",
    (screen) => {
      expect(getInitialEntries(screen).map((entry) => entry.pathname)).toEqual([
        ROUTES.home,
        screen,
      ]);
    },
  );

  it("walks back through the AI setup from who starts", () => {
    expect(getInitialEntries(ROUTES.firstPlayer)).toEqual([
      { pathname: ROUTES.home },
      { pathname: ROUTES.gameMode, state: undefined },
      { pathname: ROUTES.board, state: { mode: "ai" } },
      { pathname: ROUTES.difficulty, state: { mode: "ai", variant: "classic-3x3" } },
      {
        pathname: ROUTES.firstPlayer,
        state: { mode: "ai", variant: "classic-3x3", difficulty: "normal" },
      },
    ]);
  });

  it.each([ROUTES.board, ROUTES.difficulty])(
    "ends the AI setup at %s",
    (screen) => {
      const entries = getInitialEntries(screen);
      expect(entries[entries.length - 1]?.pathname).toBe(screen);
      expect(entries).toEqual(getInitialEntries(ROUTES.firstPlayer).slice(0, entries.length));
    },
  );

  it("walks back from the game through the PvP setup", () => {
    expect(getInitialEntries(ROUTES.game)).toEqual([
      { pathname: ROUTES.home },
      { pathname: ROUTES.gameMode, state: undefined },
      { pathname: ROUTES.board, state: { mode: "pvp" } },
      { pathname: ROUTES.game, state: { mode: "pvp", variant: "classic-3x3" } },
    ]);
  });

  // The opened screen keeps the setup it assumed before it had a history.
  it.each([
    [ROUTES.board, parseBoardRouteState],
    [ROUTES.difficulty, parseDifficultyRouteState],
    [ROUTES.firstPlayer, parseFirstPlayerRouteState],
    [ROUTES.game, parseGameRouteState],
  ] as const)("gives %s the state it falls back to", (screen, parse) => {
    expect(getInitialEntries(screen).slice(-1)[0]?.state).toEqual(parse(undefined));
  });
});
