import type { RankedSummary } from "@/features/Game/engine/types";

import { useCallback, useRef, useState } from "react";

import { useShowAfterDelay } from "@/hooks/useShowAfterDelay";
import { SCORE_VERSION, useRankingsStore } from "@/services/rankings";

import { SUMMARY_DELAY_MS } from "../constants/recordsConstants";
import { getRecordName } from "../utils/format";
import {
  getRankedResultState,
  type Resolution,
} from "../utils/getRankedResultState";
import { getRankedScore } from "../utils/score";
import { useRecordEntries } from "./useRecordEntries";

/**
 * The result of a finished ranked game: its score, its place in the records
 * and the name prompt. Pass the snapshot's `rankedSummary`; every value
 * resets when it changes, so each game is saved at most once.
 *
 * @param onSaved - Runs after a record is saved, to show it.
 */
export const useRankedResult = (
  summary: RankedSummary | null,
  onSaved: () => void,
) => {
  const table = useRecordEntries(summary?.category ?? null);
  const lastName = useRankingsStore((state) => state.lastName);
  const score = summary ? getRankedScore(summary) : null;

  const [resolution, setResolution] = useState<Resolution | null>(null);
  const isSummaryShown = useShowAfterDelay(summary, SUMMARY_DELAY_MS);
  const state = getRankedResultState({
    summary,
    score,
    table,
    resolution,
    isSummaryShown,
  });

  // The guard a second Enter in the same input chunk would still pass,
  // before the closed prompt renders.
  const savedFor = useRef<RankedSummary | null>(null);

  const save = useCallback(
    (name: string) => {
      if (summary === null || score === null) return;
      if (savedFor.current === summary) return;
      savedFor.current = summary;

      const position = useRankingsStore.getState().addRecord(summary.category, {
        name: getRecordName(name),
        score,
        scoreVersion: SCORE_VERSION,
        moves: summary.humanMoves,
        // Whole milliseconds keep the file readable; the score uses the
        // exact times.
        playerTimeMs: Math.round(summary.playerTimeMs),
        gameTimeMs: Math.round(summary.gameTimeMs),
        date: new Date().toISOString(),
      });
      setResolution({ summary, saved: true, position });
      onSaved();
    },
    [summary, score, onSaved, setResolution],
  );

  const skip = useCallback(() => {
    if (summary !== null) {
      setResolution({ summary, saved: false, position: null });
    }
  }, [summary, setResolution]);

  return { score, table, lastName, isSummaryShown, ...state, save, skip };
};

export type RankedResult = ReturnType<typeof useRankedResult>;
