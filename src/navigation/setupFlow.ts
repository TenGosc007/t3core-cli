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
