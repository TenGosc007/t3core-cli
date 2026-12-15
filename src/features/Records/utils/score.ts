import type { RankedSummary, RankedVariant } from "@/features/Game/engine/types";

/**
 * Average time per move that halves the time bonus, per board. Changing a
 * value or the formula needs a new `SCORE_VERSION` in the rankings service.
 */
const REFERENCE_MOVE_MS: Record<RankedVariant, number> = {
  "four-in-row-5x5": 5000,
  "five-in-row-7x7": 8000,
  "gomoku-15x15": 10_000,
};

const MAX_SCORE = 1000;

/**
 * The score of a ranked win, up to 1000; null for a loss, a draw or a game
 * not played by the ranked rules. Winning in few moves (`winLength / moves`)
 * scales the whole score. Half of it is kept however slow the user is; the
 * other half shrinks as the average move time grows.
 */
export const getRankedScore = (summary: RankedSummary): number | null => {
  if (!summary.verified || summary.outcome !== "win") return null;
  if (summary.humanMoves <= 0) return null;

  const efficiency = Math.min(summary.winLength / summary.humanMoves, 1);
  const averageMoveMs = summary.playerTimeMs / summary.humanMoves;
  const referenceMs = REFERENCE_MOVE_MS[summary.variant];
  const timeFactor = referenceMs / (referenceMs + averageMoveMs);
  return Math.round(MAX_SCORE * efficiency * (0.5 + 0.5 * timeFactor));
};
