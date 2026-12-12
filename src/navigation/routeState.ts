import {
  CLI_DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  GAME_MODE,
  PLAYER_SYMBOLS,
} from "@/features/Game/engine/types";
import * as z from "@/utils/zod";

const difficultySchema = z.enum(CLI_DIFFICULTIES);

const difficultyRouteStateSchema = z.object({
  mode: z.enum([GAME_MODE.ai, GAME_MODE.aivsai]),
});

const firstPlayerRouteStateSchema = z.object({
  mode: z.literal(GAME_MODE.ai),
  difficulty: difficultySchema,
});

const gameRouteStateSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal(GAME_MODE.pvp) }),
  z.extend(firstPlayerRouteStateSchema, {
    humanSymbol: z.enum(PLAYER_SYMBOLS),
  }),
  z.object({ mode: z.literal(GAME_MODE.aivsai), difficulty: difficultySchema }),
]);

/** Choices made before the difficulty screen. */
export type DifficultyRouteState = z.infer<typeof difficultyRouteStateSchema>;
/** Choices made before the "who starts" screen. */
export type FirstPlayerRouteState = z.infer<typeof firstPlayerRouteStateSchema>;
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
 * `--screen`, falls back to the AI mode on setup screens and to PvP in game.
 */
export const parseDifficultyRouteState = parseOr<DifficultyRouteState>(
  difficultyRouteStateSchema,
  { mode: GAME_MODE.ai },
);

export const parseFirstPlayerRouteState = parseOr<FirstPlayerRouteState>(
  firstPlayerRouteStateSchema,
  { mode: GAME_MODE.ai, difficulty: DEFAULT_DIFFICULTY },
);

export const parseGameRouteState = parseOr<GameRouteState>(
  gameRouteStateSchema,
  { mode: GAME_MODE.pvp },
);
