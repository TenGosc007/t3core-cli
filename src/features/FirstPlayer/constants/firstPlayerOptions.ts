import type { ListOption } from "@/components/OptionList";

/** Who opens the game; O always moves first. */
export type FirstPlayer = "human" | "ai" | "random";

export type FirstPlayerOption = ListOption & { firstPlayer: FirstPlayer };

export const FIRST_PLAYER_OPTIONS = [
  { label: "You", description: "You play O", firstPlayer: "human" },
  { label: "AI", description: "The AI plays O, you play X", firstPlayer: "ai" },
  { label: "Random", description: "Toss a coin", firstPlayer: "random" },
] as const satisfies readonly FirstPlayerOption[];
