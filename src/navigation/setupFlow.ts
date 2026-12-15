import type {
  BoardRouteState,
  DifficultyRouteState,
  FirstPlayerRouteState,
  LevelRouteState,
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
  RANKED_MODE,
  RANKED_VARIANTS,
} from "@/features/Game/engine/types";

import { ROUTES } from "./types";

// Casual: game type → mode → board → difficulty (AI modes) → who starts
// (AI mode) → game. Ranked: game type → board → level → game.

/** Casual keeps every mode and option; Ranked plays timed games for the records. */
export type GameType = "casual" | "ranked";

const STEP_LABELS = {
  [ROUTES.gameType]: "Game Type",
  [ROUTES.gameMode]: "Game Mode",
  [ROUTES.board]: "Board",
  [ROUTES.difficulty]: "Difficulty",
  [ROUTES.firstPlayer]: "Who Starts",
  [ROUTES.level]: "Level",
} as const;

export type SetupStepPath = keyof typeof STEP_LABELS;

const SETUP_STEPS: Record<GameType, readonly SetupStepPath[]> = {
  casual: [
    ROUTES.gameType,
    ROUTES.gameMode,
    ROUTES.board,
    ROUTES.difficulty,
    ROUTES.firstPlayer,
  ],
  ranked: [ROUTES.gameType, ROUTES.board, ROUTES.level],
};

/**
 * Breadcrumbs of a setup screen: its own label as `title`, and the labels
 * of the steps before it in the casual or ranked setup as `trail`.
 */
export const getSetupBreadcrumbs = (
  path: SetupStepPath,
  gameType: GameType = "casual",
) => {
  const steps = SETUP_STEPS[gameType];
  const index = Math.max(steps.indexOf(path), 0);
  return {
    title: STEP_LABELS[path],
    trail: steps.slice(0, index).map((step) => STEP_LABELS[step]),
  };
};

const isRankedVariant = (variant: CliVariant): variant is RankedVariant =>
  RANKED_VARIANTS.some((ranked) => ranked === variant);

/** The setup a board screen belongs to. */
export const getBoardGameType = ({ mode }: BoardRouteState): GameType =>
  mode === RANKED_MODE ? "ranked" : "casual";

export const getGameTypeTarget = (gameType: GameType): RouteTarget =>
  gameType === "ranked"
    ? { path: ROUTES.board, state: { mode: RANKED_MODE } }
    : { path: ROUTES.gameMode };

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
): RouteTarget => ({ path: ROUTES.game, state: { ...state, humanSymbol } });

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
// game, and Ranked on 7×7 on the level screen.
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

const getAssumedSetup = (screen: RoutePath): readonly RouteTarget[] => {
  if (screen === ROUTES.game) return PVP_SETUP;
  if (screen === ROUTES.level) return RANKED_SETUP;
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
