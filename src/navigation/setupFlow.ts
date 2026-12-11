import type {
  DifficultyRouteState,
  FirstPlayerRouteState,
} from "./routeState";
import type { RouteTarget } from "./types";
import type {
  CliDifficulty,
  GameMode,
  PlayerSymbol,
} from "@/features/Game/engine/types";

import { GAME_MODE } from "@/features/Game/engine/types";

import { ROUTES } from "./types";

// Setup order: mode → difficulty (AI modes) → who starts (AI mode) → game.

const SETUP_STEPS = [
  { path: ROUTES.gameMode, label: "Game Mode" },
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

export const getModeTarget = (mode: GameMode): RouteTarget =>
  mode === GAME_MODE.pvp
    ? { path: ROUTES.game, state: { mode } }
    : { path: ROUTES.difficulty, state: { mode } };

export const getDifficultyTarget = (
  { mode }: DifficultyRouteState,
  difficulty: CliDifficulty,
): RouteTarget =>
  mode === GAME_MODE.ai
    ? { path: ROUTES.firstPlayer, state: { mode, difficulty } }
    : { path: ROUTES.game, state: { mode, difficulty } };

export const getFirstPlayerTarget = (
  state: FirstPlayerRouteState,
  humanSymbol: PlayerSymbol,
): RouteTarget => ({ path: ROUTES.game, state: { ...state, humanSymbol } });
