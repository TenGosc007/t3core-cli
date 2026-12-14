import type {
  BoardRouteState,
  DifficultyRouteState,
  FirstPlayerRouteState,
} from "./routeState";
import type { RoutePath, RouteTarget } from "./types";
import type {
  CliDifficulty,
  CliVariant,
  GameMode,
  PlayerSymbol,
} from "@/features/Game/engine/types";

import {
  DEFAULT_DIFFICULTY,
  DEFAULT_VARIANT,
  GAME_MODE,
} from "@/features/Game/engine/types";

import { ROUTES } from "./types";

// Setup order: mode → board → difficulty (AI modes) → who starts (AI mode)
// → game.

const SETUP_STEPS = [
  { path: ROUTES.gameMode, label: "Game Mode" },
  { path: ROUTES.board, label: "Board" },
  { path: ROUTES.difficulty, label: "Difficulty" },
  { path: ROUTES.firstPlayer, label: "Who Starts" },
] as const;

export type SetupStepPath = (typeof SETUP_STEPS)[number]["path"];

/**
 * Breadcrumbs of a setup screen: its own label as `title`, and the labels
 * of the steps before it as `trail`.
 */
export const getSetupBreadcrumbs = (path: SetupStepPath) => {
  const index = SETUP_STEPS.findIndex((step) => step.path === path);
  return {
    title: SETUP_STEPS[index].label,
    trail: SETUP_STEPS.slice(0, index).map((step) => step.label),
  };
};

export const getModeTarget = (mode: GameMode): RouteTarget => ({
  path: ROUTES.board,
  state: { mode },
});

export const getBoardTarget = (
  { mode }: BoardRouteState,
  variant: CliVariant,
): RouteTarget =>
  mode === GAME_MODE.pvp
    ? { path: ROUTES.game, state: { mode, variant } }
    : { path: ROUTES.difficulty, state: { mode, variant } };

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
): RouteTarget => ({ path: ROUTES.game, state: { ...state, humanSymbol } });

/** A router history entry. */
type HistoryEntry = { pathname: RoutePath; state?: unknown };

const toHistoryEntry = (target: RouteTarget): HistoryEntry => ({
  pathname: target.path,
  state: "state" in target ? target.state : undefined,
});

// The setup a screen opened with --screen assumes, with the defaults its
// route state falls back to: the AI mode on setup screens, PvP in game.
const AI_BOARD: BoardRouteState = { mode: GAME_MODE.ai };
const AI_DIFFICULTY: DifficultyRouteState = {
  mode: GAME_MODE.ai,
  variant: DEFAULT_VARIANT,
};
const PVP_BOARD: BoardRouteState = { mode: GAME_MODE.pvp };

const AI_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameMode },
  getModeTarget(AI_BOARD.mode),
  getBoardTarget(AI_BOARD, DEFAULT_VARIANT),
  getDifficultyTarget(AI_DIFFICULTY, DEFAULT_DIFFICULTY),
];

const PVP_SETUP: readonly RouteTarget[] = [
  { path: ROUTES.gameMode },
  getModeTarget(PVP_BOARD.mode),
  getBoardTarget(PVP_BOARD, DEFAULT_VARIANT),
];

/**
 * Router history for the initial screen. A screen opened with --screen gets
 * the screens that normally lead to it, so going back walks through the
 * setup to home instead of doing nothing.
 */
export const getInitialEntries = (screen: RoutePath): HistoryEntry[] => {
  if (screen === ROUTES.home) return [{ pathname: ROUTES.home }];

  const setup = screen === ROUTES.game ? PVP_SETUP : AI_SETUP;
  const index = setup.findIndex((target) => target.path === screen);
  const steps =
    index === -1
      ? [{ pathname: screen }]
      : setup.slice(0, index + 1).map(toHistoryEntry);
  return [{ pathname: ROUTES.home }, ...steps];
};
