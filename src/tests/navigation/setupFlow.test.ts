import { describe, expect, it } from "vitest";

import {
  parseBoardRouteState,
  parseDifficultyRouteState,
  parseFirstPlayerRouteState,
  parseGameRouteState,
  parseLevelRouteState,
  parseRoomRouteState,
} from "@/navigation/routeState";
import {
  getBoardGameType,
  getBoardTarget,
  getDifficultyTarget,
  getFirstPlayerTarget,
  getGameTypeTarget,
  getInitialEntries,
  getJoinEntries,
  getLevelTarget,
  getModeTarget,
  getOnlineTarget,
  getSetupStepTitle,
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

describe("ranked setup flow", () => {
  it("leads Casual to the game mode and Ranked to the board", () => {
    expect(getGameTypeTarget("casual")).toEqual({ path: ROUTES.gameMode });
    expect(getGameTypeTarget("ranked")).toEqual({
      path: ROUTES.board,
      state: { mode: "ranked" },
    });
  });

  it("asks for the level after a ranked board", () => {
    expect(getBoardTarget({ mode: "ranked" }, "gomoku-15x15")).toEqual({
      path: ROUTES.level,
      state: { mode: "ranked", variant: "gomoku-15x15" },
    });
  });

  it("does not offer the 3×3 board in Ranked", () => {
    expect(getBoardTarget({ mode: "ranked" }, "classic-3x3")).toBeNull();
  });

  it("starts the ranked game after the level", () => {
    expect(
      getLevelTarget({ mode: "ranked", variant: "four-in-row-5x5" }, "master"),
    ).toEqual({
      path: ROUTES.game,
      state: { mode: "ranked", variant: "four-in-row-5x5", level: "master" },
    });
  });

  it("tells which setup a board screen belongs to", () => {
    expect(getBoardGameType({ mode: "ranked" })).toBe("ranked");
    expect(getBoardGameType({ mode: "aivsai" })).toBe("casual");
  });
});

describe("online setup flow", () => {
  it("asks for the board and who starts before it creates a room", () => {
    expect(getGameTypeTarget("online")).toEqual({ path: ROUTES.online });
    expect(getOnlineTarget("create")).toEqual({
      path: ROUTES.board,
      state: { mode: "online" },
    });
    expect(getBoardTarget({ mode: "online" }, "ultimate-9x9")).toEqual({
      path: ROUTES.firstPlayer,
      state: { mode: "online", variant: "ultimate-9x9" },
    });
    expect(
      getFirstPlayerTarget({ mode: "online", variant: "ultimate-9x9" }, "X"),
    ).toEqual({
      path: ROUTES.room,
      state: { role: "host", variant: "ultimate-9x9", hostSymbol: "X" },
    });
  });

  it("asks for the code before it joins a room", () => {
    expect(getOnlineTarget("join")).toEqual({ path: ROUTES.joinRoom });
  });

  it("walks back from a room opened with --screen", () => {
    expect(getInitialEntries(ROUTES.room).map((entry) => entry.pathname)).toEqual([
      ROUTES.home,
      ROUTES.gameType,
      ROUTES.online,
      ROUTES.board,
      ROUTES.firstPlayer,
      ROUTES.room,
    ]);
  });

  it("walks back from --join through the code to home", () => {
    const entries = getJoinEntries("ABCDEFGHJKMNPQRS");
    expect(entries.map((entry) => entry.pathname)).toEqual([
      ROUTES.home,
      ROUTES.gameType,
      ROUTES.online,
      ROUTES.joinRoom,
      ROUTES.room,
    ]);
    expect(entries.at(-1)?.state).toEqual({ role: "guest", code: "ABCDEFGHJKMNPQRS" });
  });
});

describe("getSetupStepTitle", () => {
  it.each([
    [ROUTES.gameType, "Game Type"],
    [ROUTES.gameMode, "Game Mode"],
    [ROUTES.board, "Board"],
    [ROUTES.difficulty, "Difficulty"],
    [ROUTES.firstPlayer, "Who Starts"],
    [ROUTES.level, "Level"],
    [ROUTES.online, "Private Room"],
    [ROUTES.joinRoom, "Room Code"],
    [ROUTES.room, "Room"],
  ] as const)("names %s %s", (path, title) => {
    expect(getSetupStepTitle(path)).toBe(title);
  });
});

describe("getInitialEntries", () => {
  it("starts at home without history", () => {
    expect(getInitialEntries(ROUTES.home)).toEqual([{ pathname: ROUTES.home }]);
  });

  it.each([ROUTES.settings, ROUTES.about, ROUTES.gameType, ROUTES.records])(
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
      { pathname: ROUTES.gameType, state: undefined },
      { pathname: ROUTES.gameMode, state: undefined },
      { pathname: ROUTES.board, state: { mode: "ai" } },
      { pathname: ROUTES.difficulty, state: { mode: "ai", variant: "classic-3x3" } },
      {
        pathname: ROUTES.firstPlayer,
        state: { mode: "ai", variant: "classic-3x3", difficulty: "normal" },
      },
    ]);
  });

  it.each([ROUTES.gameMode, ROUTES.board, ROUTES.difficulty])(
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
      { pathname: ROUTES.gameType, state: undefined },
      { pathname: ROUTES.gameMode, state: undefined },
      { pathname: ROUTES.board, state: { mode: "pvp" } },
      { pathname: ROUTES.game, state: { mode: "pvp", variant: "classic-3x3" } },
    ]);
  });

  it("walks back from the level through the ranked setup", () => {
    expect(getInitialEntries(ROUTES.level)).toEqual([
      { pathname: ROUTES.home },
      { pathname: ROUTES.gameType, state: undefined },
      { pathname: ROUTES.board, state: { mode: "ranked" } },
      { pathname: ROUTES.level, state: { mode: "ranked", variant: "five-in-row-7x7" } },
    ]);
  });

  // The opened screen keeps the setup it assumed before it had a history,
  // and the steps before it lead there.
  it.each([
    [ROUTES.board, parseBoardRouteState],
    [ROUTES.difficulty, parseDifficultyRouteState],
    [ROUTES.firstPlayer, parseFirstPlayerRouteState],
    [ROUTES.level, parseLevelRouteState],
    [ROUTES.room, parseRoomRouteState],
    [ROUTES.game, parseGameRouteState],
  ] as const)("gives %s the state it falls back to", (screen, parse) => {
    expect(getInitialEntries(screen).slice(-1)[0]?.state).toEqual(parse(undefined));
  });

  it.each([
    [ROUTES.difficulty, getBoardTarget({ mode: "ai" }, "classic-3x3")],
    [ROUTES.game, getBoardTarget({ mode: "pvp" }, "classic-3x3")],
    [ROUTES.level, getBoardTarget({ mode: "ranked" }, "five-in-row-7x7")],
  ] as const)("reaches %s with the state the board screen passes", (screen, target) => {
    expect(target).not.toBeNull();
    const entry = getInitialEntries(screen).find(
      (candidate) => candidate.pathname === target?.path,
    );
    expect(entry?.state).toEqual(target && "state" in target ? target.state : undefined);
  });
});
