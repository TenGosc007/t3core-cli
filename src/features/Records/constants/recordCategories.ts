import type { RankedLevel, RankedVariant } from "@/features/Game/engine/types";

import {
  DEFAULT_RANKED_VARIANT,
  getRankedCategory,
  RANKED_LEVELS,
  RANKED_VARIANTS,
} from "@/features/Game/engine/gameEngine";

/** Short board names for headers and tables. */
const BOARD_LABELS: Record<RankedVariant, string> = {
  "four-in-row-5x5": "5×5",
  "five-in-row-7x7": "7×7",
  "gomoku-15x15": "15×15",
};

/** One records table: a ranked board and level. */
export type RecordCategory = {
  /** The table's key in the rankings store. */
  key: string;
  level: RankedLevel;
  boardLabel: string;
};

/** Every records table, by board from the smallest, then by level. */
export const RECORD_CATEGORIES: readonly RecordCategory[] =
  RANKED_VARIANTS.flatMap((variant) =>
    RANKED_LEVELS.map((level) => ({
      key: getRankedCategory(variant, level),
      level,
      boardLabel: BOARD_LABELS[variant],
    })),
  );

const DEFAULT_CATEGORY = getRankedCategory(DEFAULT_RANKED_VARIANT, "master");

/**
 * The position of a category in `RECORD_CATEGORIES`, or of 7×7 Master when
 * the key is null or unknown.
 */
export const getCategoryIndex = (key: string | null): number => {
  const index = RECORD_CATEGORIES.findIndex((category) => category.key === key);
  return index === -1
    ? RECORD_CATEGORIES.findIndex((category) => category.key === DEFAULT_CATEGORY)
    : index;
};
