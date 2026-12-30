import type {
  CliDifficulty,
  CliVariant,
  GameMode,
  PlayerSymbol,
  RankedLevel,
} from "@/features/Game/engine/types";
import type { ONLINE_MODE, RANKED_MODE } from "@/features/Game/engine/types";
import type { GameType, ROUTES, RouteState } from "@/navigation";

import { getBoardVariantLabel } from "@/features/BoardVariant";
import { DIFFICULTY_OPTIONS } from "@/features/Difficulty";
import { GAME_MODE_OPTIONS } from "@/features/GameMode";
import { GAME_TYPE_OPTIONS } from "@/features/GameType";
import { RANKED_LEVEL_DETAILS } from "@/features/RankedLevel";
import { getBoardGameType } from "@/navigation";

/**
 * The choices a setup screen's route state holds. Each screen's state
 * carries every earlier choice, so no screen needs the ones before it.
 */
type SetupChoices = {
  /** Only for screens whose route state does not name a mode. */
  gameType?: GameType;
  mode?: GameMode | typeof RANKED_MODE | typeof ONLINE_MODE;
  variant?: CliVariant;
  difficulty?: CliDifficulty;
  level?: RankedLevel;
  humanSymbol?: PlayerSymbol;
};

type GameRouteState = RouteState[typeof ROUTES.game];

const getGameType = ({ gameType, mode }: SetupChoices): GameType | undefined =>
  gameType ?? (mode && getBoardGameType({ mode }));

/** Each label as its option shows it; unknown values are left out. */
const getChoiceLabels = (choices: SetupChoices): string[] => {
  const { mode, variant, difficulty, level } = choices;
  const gameType = getGameType(choices);
  const labels = [
    GAME_TYPE_OPTIONS.find((option) => option.gameType === gameType)?.label,
    GAME_MODE_OPTIONS.find((option) => option.mode === mode)?.label,
    variant && getBoardVariantLabel(variant),
    DIFFICULTY_OPTIONS.find((option) => option.difficulty === difficulty)
      ?.label,
    level && RANKED_LEVEL_DETAILS[level].label,
  ];
  return labels.filter((label) => label !== undefined);
};

/**
 * The breadcrumb's earlier steps on a setup screen: the choices made so far,
 * such as ["🎮 Casual", "Player vs AI", "7×7"]. Pass the screen's route
 * state; the game mode screen, which has none, passes `{ gameType: "casual" }`.
 */
export const getSetupTrail = (choices: SetupChoices): string[] =>
  getChoiceLabels(choices);

/**
 * Every choice of a game in one line for its info panel, such as
 * "🎮 Casual · Player vs AI · 7×7 · Normal · You play O".
 */
export const getGameSetupLabel = (config: GameRouteState): string => {
  const labels = getChoiceLabels(config);
  if ("humanSymbol" in config) labels.push(`You play ${config.humanSymbol}`);
  return labels.join(" · ");
};

/** The same line for an online game, such as "🌐 Online · 5×5 · You play X". */
export const getOnlineSetupLabel = (
  variant: CliVariant,
  localSymbol: PlayerSymbol | undefined,
): string => {
  const labels = getChoiceLabels({ gameType: "online", variant });
  if (localSymbol) labels.push(`You play ${localSymbol}`);
  return labels.join(" · ");
};
