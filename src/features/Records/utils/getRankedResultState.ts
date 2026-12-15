import type { RankedSummary } from "@/features/Game/engine/types";
import type { RecordEntry } from "@/services/rankings";

import { getRecordPosition } from "@/services/rankings";

/** How the user answered the name prompt of one game. */
export type Resolution = {
  summary: RankedSummary;
  saved: boolean;
  /** The saved entry's place, or null when skipped or no longer in the table. */
  position: number | null;
};

type ResultInput = {
  summary: RankedSummary | null;
  score: number | null;
  /** The current entries of the summary's category, best first. */
  table: readonly RecordEntry[];
  /** The latest answer to the name prompt, of this game or an earlier one. */
  resolution: Resolution | null;
  isSummaryShown: boolean;
};

/**
 * Where a finished ranked game stands: its place in the records, whether it
 * waits for a name, and when Enter may play again.
 */
export const getRankedResultState = ({
  summary,
  score,
  table,
  resolution,
  isSummaryShown,
}: ResultInput) => {
  const resolved = resolution?.summary === summary ? resolution : null;
  const openPosition = score === null ? null : getRecordPosition(table, score);
  // A result that makes the top 10 asks for a name; until it is saved or
  // skipped, leaving the screen and playing again wait.
  const isPending = openPosition !== null && resolved === null;
  const isPromptOpen = isSummaryShown && isPending;
  const savedPosition = resolved?.saved ? resolved.position : null;

  return {
    /** The place the score takes, or would take, in the table. */
    position: resolved?.saved ? savedPosition : openPosition,
    /** The saved entry's place, to highlight it; null until saved. */
    savedPosition,
    isPromptOpen,
    /** The result waits for its name, so `q` and `Esc` must not leave. */
    isHoldingLeave: isPending,
    /**
     * Changes when the lock before playing again starts: when the summary
     * appears and when the prompt is answered. Null while Enter must wait.
     */
    playAgainKey: !isSummaryShown || isPromptOpen ? null : (resolved ?? summary),
  };
};
