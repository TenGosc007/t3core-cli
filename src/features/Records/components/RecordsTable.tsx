import type { RecordEntry } from "@/services/rankings";

import { Box, Text } from "ink";

import { formatDuration } from "@/utils/formatDuration";

import { formatDate } from "../utils/format";

type Props = {
  /** The current entries of one category, best first. */
  entries: readonly RecordEntry[];
  /** The place to highlight, such as a record just saved. */
  highlightPosition?: number | null;
};

type Cells = {
  marker: string;
  position: string;
  name: string;
  score: string;
  moves: string;
  time: string;
  date: string;
};

// Column widths in characters; numbers align right.
const Row = ({ cells, ...textProps }: { cells: Cells; bold?: boolean; dimColor?: boolean; inverse?: boolean }) => (
  <Box>
    <Box width={2}>
      <Text {...textProps}>{cells.marker}</Text>
    </Box>
    <Box width={4}>
      <Text {...textProps}>{cells.position}</Text>
    </Box>
    <Box width={13}>
      <Text {...textProps} wrap="truncate">
        {cells.name}
      </Text>
    </Box>
    <Box width={6} justifyContent="flex-end">
      <Text {...textProps}>{cells.score}</Text>
    </Box>
    <Box width={7} justifyContent="flex-end">
      <Text {...textProps}>{cells.moves}</Text>
    </Box>
    <Box width={8} justifyContent="flex-end">
      <Text {...textProps}>{cells.time}</Text>
    </Box>
    <Box width={12} justifyContent="flex-end">
      <Text {...textProps}>{cells.date}</Text>
    </Box>
  </Box>
);

const HEADER: Cells = {
  marker: "",
  position: "#",
  name: "Name",
  score: "Score",
  moves: "Moves",
  time: "Time",
  date: "Date",
};

/** One category's top 10: place, name, score, moves, the user's time and date. */
export const RecordsTable = ({ entries, highlightPosition = null }: Props) => {
  if (entries.length === 0) {
    return <Text dimColor>No records yet: win a ranked game</Text>;
  }

  return (
    <Box flexDirection="column">
      <Row cells={HEADER} bold dimColor />
      {entries.map((entry, index) => {
        const position = index + 1;
        const isHighlighted = position === highlightPosition;
        return (
          <Row
            key={`${position}-${entry.date}-${entry.name}`}
            inverse={isHighlighted}
            bold={isHighlighted}
            cells={{
              marker: isHighlighted ? "▶" : "",
              position: `${position}.`,
              name: entry.name,
              score: String(entry.score),
              moves: String(entry.moves),
              time: formatDuration(entry.playerTimeMs),
              date: formatDate(entry.date),
            }}
          />
        );
      })}
    </Box>
  );
};
