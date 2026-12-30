import type {
  BoardRouteState,
  DifficultyRouteState,
  FirstPlayerRouteState,
  LevelRouteState,
  RoomRouteState,
} from "./routeState";
import type { RoutePath, RouteTarget } from "./types";
import type {
  CliDifficulty,
  CliVariant,
  GameMode,
  PlayerSymbol,
  RankedLevel,
  RankedVariant,
} from "@/features/Game/engine/types";

import {
  DEFAULT_DIFFICULTY,
  DEFAULT_RANKED_VARIANT,
  DEFAULT_VARIANT,
  GAME_MODE,
  ONLINE_MODE,
  PLAYER_SYMBOLS,
  RANKED_MODE,
  RANKED_VARIANTS,
} from "@/features/Game/engine/types";

import { ROUTES } from "./types";

// Casual: game type → mode → board → difficulty (AI modes) → who starts
// (AI mode) → game. Ranked: game type → board → level → game. Online: game
// type → online → board → who starts → room, or online → code → room.

/**
 * Casual keeps every mode and option; Ranked plays timed games for the
 * records; Online plays against someone on another computer.
 */
export type GameType = "casual" | "ranked" | "online";

const STEP_LABELS = {
  [ROUTES.gameType]: "Game Type",
  [ROUTES.gameMode]: "Game Mode",
  [ROUTES.board]: "Board",
  [ROUTES.difficulty]: "Difficulty",
  [ROUTES.firstPlayer]: "Who Starts",
  [ROUTES.level]: "Level",
  [ROUTES.online]: "Private Room",
  [ROUTES.joinRoom]: "Room Code",
  [ROUTES.room]: "Room",
} as const;

export type SetupStepPath = keyof typeof STEP_LABELS;

/**
 * A setup screen's name for the end of its breadcrumb. The steps before it
 * show the choices made there; see `src/screens/setupTrail.ts`.
 */
export const getSetupStepTitle = (path: SetupStepPath): string =>
  STEP_LABELS[path];

const isRankedVariant = (variant: CliVariant): variant is RankedVariant =>
  RANKED_VARIANTS.some((ranked) => ranked === variant);

/** The setup a board screen belongs to. */
export const getBoardGameType = ({ mode }: BoardRouteState): GameType => {
  if (mode === RANKED_MODE) return "ranked";
  return mode === ONLINE_MODE ? "online" : "casual";
};

export const getGameTypeTarget = (gameType: GameType): RouteTarget => {
  if (gameType === "ranked") {
    return { path: ROUTES.board, state: { mode: RANKED_MODE } };
  }
  return { path: gameType === "online" ? ROUTES.online : ROUTES.gameMode };
};

/** Creating a room starts with its board; joining one asks for its code. */
export const getOnlineTarget = (action: "create" | "join"): RouteTarget =>
  action === "create"
    ? { path: ROUTES.board, state: { mode: ONLINE_MODE } }
    : { path: ROUTES.joinRoom };

export const getJoinTarget = (code: string): RouteTarget => ({
  path: ROUTES.room,
  state: { role: "guest", code },
});

export const getModeTarget = (mode: GameMode): RouteTarget => ({
  path: ROUTES.board,
  state: { mode },
});

/**
 * The step after the board, or null for a board Ranked does not offer; its
 * board screen lists only the ranked boards.
 */
export const getBoardTarget = (
  { mode }: BoardRouteState,
  variant: CliVariant,
): RouteTarget | null => {
  if (mode === RANKED_MODE) {
    return isRankedVariant(variant)
      ? { path: ROUTES.level, state: { mode, variant } }
      : null;
  }
  if (mode === ONLINE_MODE) {
    return { path: ROUTES.firstPlayer, state: { mode, variant } };
  }
  return mode === GAME_MODE.pvp
    ? { path: ROUTES.game, state: { mode, variant } }
    : { path: ROUTES.difficulty, state: { mode, variant } };
};

export const getDifficultyTarget = (
  { mode, variant }: DifficultyRouteState,
  difficulty: CliDifficulty,
): RouteTarget =>
  mode === GAME_MODE.ai
    ? { path: ROUTES.firstPlayer, state: { mode, variant, difficulty } }
    : { path: ROUTES.game, state: { mode, variant, difficulty } };

export const getFirstPlayerTarget = (
  state: FirstPlayerRouteState,
  humanSymbol: PlayerSymbol,
): RouteTarget =>
  state.mode === ONLINE_MODE
    ? {
        path: ROUTES.room,
        state: { role: "host", variant: state.variant, hostSymbol: humanSymbol },
      }
    : { path: ROUTES.game, state: { ...state, humanSymbol } };

export const getLevelTarget = (
  state: LevelRouteState,
  level: RankedLevel,
): RouteTarget => ({ path: ROUTES.game, state: { ...state, level } });

/** A router history entry. */
type HistoryEntry = { pathname: RoutePath; state?: unknown };

const toHistoryEntry = (target: RouteTarget): HistoryEntry => ({
  pathname: target.path,
  state: "state" in target ? target.state : undefined,
});

// The setup a screen opened with --screen assumes, with the defaults its
// route state falls back to: the AI mode on casual setup screens, PvP in
// game, Ranked on 7×7 on the level screen, and a new 3×3 room.
const AI_DIFFICULTY: DifficultyRouteState = {
  mode: GAME_MODE.ai,
  variant: DEFAULT_VARIANT,
};
const RANKED_LEVEL: LevelRouteState = {
  mode: RANKED_MODE,
  variant: DEFAULT_RANKED_VARIANT,
};

const AI_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameType },
  getGameTypeTarget("casual"),
  getModeTarget(GAME_MODE.ai),
  { path: ROUTES.difficulty, state: AI_DIFFICULTY },
  getDifficultyTarget(AI_DIFFICULTY, DEFAULT_DIFFICULTY),
];

const PVP_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameType },
  getGameTypeTarget("casual"),
  getModeTarget(GAME_MODE.pvp),
  { path: ROUTES.game, state: { mode: GAME_MODE.pvp, variant: DEFAULT_VARIANT } },
];

const RANKED_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameType },
  getGameTypeTarget("ranked"),
  { path: ROUTES.level, state: RANKED_LEVEL },
];

const ONLINE_ROOM: RoomRouteState = {
  role: "host",
  variant: DEFAULT_VARIANT,
  hostSymbol: PLAYER_SYMBOLS[0],
};

const CREATE_ROOM_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameType },
  getGameTypeTarget("online"),
  getOnlineTarget("create"),
  {
    path: ROUTES.firstPlayer,
    state: { mode: ONLINE_MODE, variant: DEFAULT_VARIANT },
  },
  { path: ROUTES.room, state: ONLINE_ROOM },
];

const JOIN_ROOM_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameType },
  getGameTypeTarget("online"),
  getOnlineTarget("join"),
];

const getAssumedSetup = (screen: RoutePath): readonly RouteTarget[] => {
  if (screen === ROUTES.game) return PVP_SETUP;
  if (screen === ROUTES.level) return RANKED_SETUP;
  if (screen === ROUTES.joinRoom) return JOIN_ROOM_SETUP;
  if (screen === ROUTES.online || screen === ROUTES.room) {
    return CREATE_ROOM_SETUP;
  }
  return AI_SETUP;
};

/**
 * Router history for the initial screen. A screen opened with --screen gets
 * the screens that normally lead to it, so going back walks through the
 * setup to home instead of doing nothing.
 */
export const getInitialEntries = (screen: RoutePath): HistoryEntry[] => {
  if (screen === ROUTES.home) return [{ pathname: ROUTES.home }];

  const setup = getAssumedSetup(screen);
  const index = setup.findIndex((target) => target.path === screen);
  const steps =
    index === -1
      ? [{ pathname: screen }]
      : setup.slice(0, index + 1).map(toHistoryEntry);
  return [{ pathname: ROUTES.home }, ...steps];
};

/** Router history for `--join`: going back leads to the code, then the setup. */
export const getJoinEntries = (code: string): HistoryEntry[] => [
  { pathname: ROUTES.home },
  ...[...JOIN_ROOM_SETUP, getJoinTarget(code)].map(toHistoryEntry),
];
