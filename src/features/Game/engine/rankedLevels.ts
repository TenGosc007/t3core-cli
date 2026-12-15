import type { RankedLevel, RankedVariant } from "./types";
import type { AIConfig } from "t3core";

type AlphaBetaCustom = { maxDepth: number; mistakeRate: number };

/** An alpha-beta preset or custom search, without a seed. */
type RankedAI =
  | { engine: "alphabeta"; difficulty: "hard" }
  | { engine: "alphabeta"; difficulty: "custom"; custom: AlphaBetaCustom };

/**
 * Master v1: deeper than hard with fewer mistakes, below expert. Changing a
 * value makes earlier ranked results incomparable.
 */
const MASTER: Record<RankedVariant, AlphaBetaCustom> = {
  "four-in-row-5x5": { maxDepth: 5, mistakeRate: 0.05 },
  "five-in-row-7x7": { maxDepth: 4, mistakeRate: 0.05 },
  "gomoku-15x15": { maxDepth: 4, mistakeRate: 0.05 },
};

/** The AI of a ranked level on a ranked board. */
export const getRankedAI = (
  level: RankedLevel,
  variant: RankedVariant,
): RankedAI & AIConfig =>
  level === "challenger"
    ? { engine: "alphabeta", difficulty: "hard" }
    : { engine: "alphabeta", difficulty: "custom", custom: MASTER[variant] };
