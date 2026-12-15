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

/**
 * Versioned level IDs for the records: a level whose AI changes gets a new
 * version, and with it new tables, so results stay comparable.
 */
const LEVEL_IDS: Record<RankedLevel, string> = {
  challenger: "challenger-v1",
  master: "master-v1",
};

/** The records table of a board and level, such as "five-in-row-7x7/master-v1". */
export const getRankedCategory = (
  variant: RankedVariant,
  level: RankedLevel,
): string => `${variant}/${LEVEL_IDS[level]}`;
