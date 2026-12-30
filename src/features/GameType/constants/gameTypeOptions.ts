import type { ListOption } from "@/components/OptionList";
import type { GameType } from "@/navigation";

// Single-code-point emoji only: a variation selector can make a terminal
// draw the emoji at the wrong width and shift the layout.
export const GAME_TYPE_OPTIONS = [
  {
    label: "🎮 Casual",
    description: "Play your way: any mode, board and difficulty",
    gameType: "casual",
  },
  {
    label: "🏆 Ranked",
    description: "Timed games against the AI for the records",
    gameType: "ranked",
  },
  {
    label: "🌐 Online",
    description: "Play a friend on another computer in a private room",
    gameType: "online",
  },
] as const satisfies readonly (ListOption & { gameType: GameType })[];

export type GameTypeOption = (typeof GAME_TYPE_OPTIONS)[number];
