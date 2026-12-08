import type { GameMode } from "@/features/Game/engine/types";

import { GAME_MODE } from "@/features/Game/engine/types";
import { ROUTES } from "@/navigation";

export const GAME_MODE_OPTIONS = [
  { label: "Player vs Player", route: ROUTES.game, mode: GAME_MODE.pvp },
  { label: "Player vs AI", route: ROUTES.game, mode: GAME_MODE.ai },
] as const satisfies readonly {
  label: string;
  route: typeof ROUTES.game;
  mode: GameMode;
}[];

export type GameModeOption = (typeof GAME_MODE_OPTIONS)[number];
