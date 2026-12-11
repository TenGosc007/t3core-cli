import type { ListOption } from "@/components/OptionList";
import type { GameMode } from "@/features/Game/engine/types";

import { GAME_MODE } from "@/features/Game/engine/types";

export const GAME_MODE_OPTIONS = [
  {
    label: "Player vs Player",
    description: "Two players on one terminal",
    mode: GAME_MODE.pvp,
  },
  {
    label: "Player vs AI",
    description: "Play against the computer",
    mode: GAME_MODE.ai,
  },
  {
    label: "AI vs AI",
    description: "Watch the computer play itself",
    mode: GAME_MODE.aivsai,
  },
] as const satisfies readonly (ListOption & { mode: GameMode })[];

export type GameModeOption = (typeof GAME_MODE_OPTIONS)[number];
