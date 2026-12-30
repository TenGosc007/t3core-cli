import type { ListOption } from "@/components/OptionList";
import type { ROUTES, RouteState } from "@/navigation";

import { ONLINE_MODE } from "@/features/Game/engine/types";

type FirstPlayerRouteState = RouteState[typeof ROUTES.firstPlayer];

/** Who opens the game; O always moves first. */
export type FirstPlayer = "human" | "opponent" | "random";

export type FirstPlayerOption = ListOption & { firstPlayer: FirstPlayer };

const FIRST_PLAYER_OPTIONS = [
  { label: "You", description: "You play O", firstPlayer: "human" },
  { label: "AI", description: "The AI plays O, you play X", firstPlayer: "opponent" },
  { label: "Random", description: "Toss a coin", firstPlayer: "random" },
] as const satisfies readonly FirstPlayerOption[];

const ONLINE_FIRST_PLAYER_OPTIONS = [
  { label: "You", description: "You play O", firstPlayer: "human" },
  {
    label: "Opponent",
    description: "Your opponent plays O, you play X",
    firstPlayer: "opponent",
  },
  { label: "Random", description: "Toss a coin", firstPlayer: "random" },
] as const satisfies readonly FirstPlayerOption[];

export const getFirstPlayerOptions = (
  mode: FirstPlayerRouteState["mode"],
): readonly FirstPlayerOption[] =>
  mode === ONLINE_MODE ? ONLINE_FIRST_PLAYER_OPTIONS : FIRST_PLAYER_OPTIONS;
