import type { RankedResult } from "../hooks/useRankedResult";
import type { RankedSummary } from "@/features/Game/engine/types";

import { Text } from "ink";

import { getScoreText } from "../utils/getScoreText";
import { RankedSummaryView } from "./RankedSummaryView";
import { RecordNamePrompt } from "./RecordNamePrompt";
import { RecordsTable } from "./RecordsTable";

type Props = {
  view: "summary" | "records";
  summary: RankedSummary;
  result: RankedResult;
  boardLabel: string;
  levelLabel: string;
};

/** The summary or the records of a finished ranked game. */
export const RankedAfterGame = ({
  view,
  summary,
  result,
  boardLabel,
  levelLabel,
}: Props) => {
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
      <Text dimColor>← → Board · Summary · Records</Text>
    );

  return (
    <RankedSummaryView
      summary={summary}
      boardLabel={boardLabel}
      levelLabel={levelLabel}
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
