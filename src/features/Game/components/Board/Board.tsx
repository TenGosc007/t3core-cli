import type { BoardField } from "../../engine/gameEngine";
import type { WinningLines } from "./boardAdapter";

import { Box } from "ink";
import { Fragment, useMemo } from "react";

import { toGrid } from "./boardAdapter";
import { BoardRow } from "./components/BoardRow";
import { Border } from "./components/Border";

type BoardProps = {
  board: readonly BoardField[];
  selectedCell: number;
  /** Lines to highlight; pass them only for the board they belong to. */
  winningLines?: WinningLines;
  /** False in history mode: the selection keeps only its brackets. */
  highlightSelection?: boolean;
  dimColor?: boolean;
};

export const Board = ({
  board,
  selectedCell,
  winningLines,
  highlightSelection,
  dimColor,
}: BoardProps) => {
  const grid = useMemo(
    () => toGrid(board, selectedCell, winningLines, highlightSelection),
    [board, selectedCell, winningLines, highlightSelection],
  );

  return (
    <Box flexDirection="column" alignSelf="center">
      <Border type="top" />
      {grid.map((cells, row) => (
        <Fragment key={row}>
          <BoardRow cells={cells} dimColor={dimColor} />
          {row < grid.length - 1 && <Border type="mid" />}
        </Fragment>
      ))}
      <Border type="bot" />
    </Box>
  );
};
