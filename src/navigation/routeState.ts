import {
  CLI_DIFFICULTIES,
  CLI_VARIANTS,
  DEFAULT_DIFFICULTY,
  DEFAULT_RANKED_VARIANT,
  DEFAULT_VARIANT,
  GAME_MODE,
  PLAYER_SYMBOLS,
  RANKED_LEVELS,
  RANKED_MODE,
  RANKED_VARIANTS,
} from "@/features/Game/engine/types";
import * as z from "@/utils/zod";

const difficultySchema = z.enum(CLI_DIFFICULTIES);
const variantSchema = z.enum(CLI_VARIANTS);
const rankedVariantSchema = z.enum(RANKED_VARIANTS);

const boardRouteStateSchema = z.object({
  mode: z.enum([GAME_MODE.pvp, GAME_MODE.ai, GAME_MODE.aivsai, RANKED_MODE]),
});

const difficultyRouteStateSchema = z.object({
  mode: z.enum([GAME_MODE.ai, GAME_MODE.aivsai]),
  variant: variantSchema,
});

const firstPlayerRouteStateSchema = z.object({
  mode: z.literal(GAME_MODE.ai),
  variant: variantSchema,
  difficulty: difficultySchema,
});

const levelRouteStateSchema = z.object({
  mode: z.literal(RANKED_MODE),
  variant: rankedVariantSchema,
});

const gameRouteStateSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal(GAME_MODE.pvp), variant: variantSchema }),
  z.extend(firstPlayerRouteStateSchema, {
    humanSymbol: z.enum(PLAYER_SYMBOLS),
  }),
  z.object({
    mode: z.literal(GAME_MODE.aivsai),
    variant: variantSchema,
    difficulty: difficultySchema,
  }),
  z.extend(levelRouteStateSchema, { level: z.enum(RANKED_LEVELS) }),
]);

/** Choices made before the board screen. */
export type BoardRouteState = z.infer<typeof boardRouteStateSchema>;
/** Choices made before the difficulty screen. */
export type DifficultyRouteState = z.infer<typeof difficultyRouteStateSchema>;
/** Choices made before the "who starts" screen. */
export type FirstPlayerRouteState = z.infer<typeof firstPlayerRouteStateSchema>;
/** Choices made before the ranked level screen. */
export type LevelRouteState = z.infer<typeof levelRouteStateSchema>;
/** Complete game setup; a `GameConfig` without a seed. */
export type GameRouteState = z.infer<typeof gameRouteStateSchema>;

const parseOr =
  <T>(schema: z.ZodMiniType<T>, fallback: T) =>
  (state: unknown): T => {
    const result = schema.safeParse(state);
    return result.success ? result.data : fallback;
  };

/**
 * Validates navigation state. A missing or invalid state, for example after
 * `--screen`, falls back to the AI mode on setup screens and to PvP in game,
 * on the classic board; the level screen falls back to Ranked on 7×7.
 */
export const parseBoardRouteState = parseOr<BoardRouteState>(
  boardRouteStateSchema,
  { mode: GAME_MODE.ai },
);

export const parseDifficultyRouteState = parseOr<DifficultyRouteState>(
  difficultyRouteStateSchema,
  { mode: GAME_MODE.ai, variant: DEFAULT_VARIANT },
);

export const parseFirstPlayerRouteState = parseOr<FirstPlayerRouteState>(
  firstPlayerRouteStateSchema,
  {
    mode: GAME_MODE.ai,
    variant: DEFAULT_VARIANT,
    difficulty: DEFAULT_DIFFICULTY,
  },
);

export const parseLevelRouteState = parseOr<LevelRouteState>(
  levelRouteStateSchema,
  { mode: RANKED_MODE, variant: DEFAULT_RANKED_VARIANT },
);

export const parseGameRouteState = parseOr<GameRouteState>(
  gameRouteStateSchema,
  { mode: GAME_MODE.pvp, variant: DEFAULT_VARIANT },
);
