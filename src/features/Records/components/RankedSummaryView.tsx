import type { RankedSummary } from "@/features/Game/engine/types";
import type { ReactNode } from "react";

import { Box, Text } from "ink";

import { formatDuration } from "@/utils/formatDuration";

import { formatSeconds } from "../utils/format";

type Props = {
  summary: RankedSummary;
  /** The board, such as "7×7". */
  boardLabel: string;
  /** The level, such as "👑 Master". */
  levelLabel: string;
  scoreText: string;
  /** The last row: the name prompt, or a hint. */
  footer: ReactNode;
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <Box>
    <Box width={14}>
      <Text dimColor>{label}</Text>
    </Box>
    <Text>{value}</Text>
  </Box>
);

/** What a finished ranked game took: score, times, moves and board use. */
export const RankedSummaryView = ({
  summary,
  boardLabel,
  levelLabel,
  scoreText,
  footer,
}: Props) => {
  const perMove =
    summary.humanMoves > 0
      ? ` (${formatSeconds(summary.playerTimeMs / summary.humanMoves)} / move)`
      : "";
  const filled = Math.round((summary.occupiedCells / summary.totalCells) * 100);

  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Text bold>
        Ranked · {boardLabel} · {levelLabel}
      </Text>
      <Row label="Score" value={scoreText} />
      <Row label="Game time" value={formatDuration(summary.gameTimeMs)} />
      <Row
        label="Your time"
        value={`${formatDuration(summary.playerTimeMs)}${perMove}`}
      />
      <Row label="AI time" value={formatDuration(summary.aiTimeMs)} />
      <Row
        label="Moves"
        value={`you ${summary.humanMoves} · AI ${summary.aiMoves}`}
      />
      <Row
        label="Board filled"
        value={`${summary.occupiedCells} / ${summary.totalCells} (${filled} %)`}
      />
      <Box height={1}>{footer}</Box>
    </Box>
  );
};
