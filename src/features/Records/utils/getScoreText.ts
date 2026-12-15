import type { RankedSummary } from "@/features/Game/engine/types";
import type { RecordEntry } from "@/services/rankings";

import { MAX_RECORDS } from "@/services/rankings";

type ScoreTextInput = {
  summary: Pick<RankedSummary, "outcome" | "verified">;
  score: number | null;
  /** The place the score takes or would take in the table, or null. */
  position: number | null;
  /** The current entries of the category, best first. */
  table: readonly RecordEntry[];
};

/** The score row of the summary: the score and where it stands. */
export const getScoreText = ({
  summary,
  score,
  position,
  table,
}: ScoreTextInput): string => {
  if (!summary.verified) return "No score: not played by the ranked rules";
  if (score === null) return "No score: only wins count";
  if (position === 1) return `${score} · New record! 🏆`;
  if (position !== null) return `${score} · #${position} in the top 10`;

  const tenth = table[MAX_RECORDS - 1]?.score;
  return tenth === score
    ? `${score} · equals the 10th place, not enough`
    : `${score} · not in the top 10 (10th: ${tenth})`;
};
