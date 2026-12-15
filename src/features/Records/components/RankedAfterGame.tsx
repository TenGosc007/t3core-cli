import type { RankedResult } from "../hooks/useRankedResult";
import type { RankedLevel, RankedSummary } from "@/features/Game/engine/types";
import type { AfterGameView } from "@/features/Game/reducers/gameReducer";

import { Text } from "ink";

import { useSettingsArrowNav } from "@/services/settings";

import { getScoreText } from "../utils/getScoreText";
import { RankedSummaryView } from "./RankedSummaryView";
import { RecordNamePrompt } from "./RecordNamePrompt";
import { RecordsTable } from "./RecordsTable";

type Props = {
  /** The view in the board's place; nothing is shown for the board or null. */
  view: AfterGameView | null;
  /** The finished ranked game; null shows nothing. */
  summary: RankedSummary | null;
  result: RankedResult;
  boardLabel: string;
  /** The label of each level, such as "👑 Master". */
  levelLabels: Record<RankedLevel, { label: string }>;
};

/** The summary or the records of a finished ranked game. */
export const RankedAfterGame = ({
  view,
  summary,
  result,
  boardLabel,
  levelLabels,
}: Props) => {
  const arrowNav = useSettingsArrowNav();
  if (summary === null || view === null || view === "board") return null;
  if (view === "records") {
    return (
      <RecordsTable
        entries={result.table}
        highlightPosition={result.savedPosition}
      />
    );
  }

  const footer =
    result.isPromptOpen && result.position !== null ? (
      <RecordNamePrompt
        position={result.position}
        initialName={result.lastName}
        onSave={result.save}
        onSkip={result.skip}
      />
    ) : (
      <Text dimColor>
        {arrowNav
          ? "← → Board · Summary · Records"
          : "1 Board · 2 Summary · 3 Records"}
      </Text>
    );

  return (
    <RankedSummaryView
      summary={summary}
      boardLabel={boardLabel}
      levelLabel={levelLabels[summary.level].label}
      scoreText={getScoreText({
        summary,
        score: result.score,
        position: result.position,
        table: result.table,
      })}
      footer={footer}
    />
  );
};
