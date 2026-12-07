import { z } from "zod";

import { DEFAULT_GAME_MODE, GAME_MODES } from "@/features/Game/engine/types";

const gameRouteStateSchema = z.object({ mode: z.enum(GAME_MODES) });

export type GameRouteState = z.infer<typeof gameRouteStateSchema>;

/** Validates navigation state; a missing or invalid state starts PvP. */
export const parseGameRouteState = (state: unknown): GameRouteState => {
  const result = gameRouteStateSchema.safeParse(state);
  return result.success ? result.data : { mode: DEFAULT_GAME_MODE };
};
