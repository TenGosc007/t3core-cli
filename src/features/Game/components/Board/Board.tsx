import type { BoardField, VariantDescriptor } from "../../engine/gameEngine";
import type { BoardMarks } from "./boardAdapter";

import { Box } from "ink";
import { Fragment, useMemo } from "react";

import { getCellLabelWidth, toGrid } from "./boardAdapter";
import { BoardRow } from "./components/BoardRow";
import { Border } from "./components/Border";
import { isMajorLine } from "./constants";

type BoardProps = BoardMarks & {
  board: readonly BoardField[];
  /** Cells per row, from the game's variant. */
  columns: number;
  selectedCell: number;
  /** Size of the small boards, set apart by double lines; null for none. */
  smallBoards?: VariantDescriptor["smallBoards"];
  dimColor?: boolean;
};

export const Board = ({
  board,
  columns,
  selectedCell,
  smallBoards = null,
  showNumbers,
  winningLines,
  highlightSelection,
  lastOpponentMove,
  vanishing,
  ultimateCells,
  dimColor,
}: BoardProps) => {
  const grid = useMemo(
    () =>
      toGrid(board, columns, selectedCell, {
        showNumbers,
        winningLines,
        highlightSelection,
        lastOpponentMove,
        vanishing,
        ultimateCells,
      }),
    [
      board,
      columns,
      selectedCell,
      showNumbers,
      winningLines,
      highlightSelection,
      lastOpponentMove,
      vanishing,
      ultimateCells,
    ],
  );
  const labelWidth = getCellLabelWidth(board.length, showNumbers);
  const smallBoardCols = smallBoards?.columns ?? null;
  const smallBoardRows = smallBoards?.rows ?? null;
  const border = { cols: columns, labelWidth, smallBoardCols };

  return (
    <Box flexDirection="column" alignSelf="center">
      <Border type="top" {...border} />
      {grid.map((cells, row) => (
        <Fragment key={row}>
          <BoardRow
            cells={cells}
            labelWidth={labelWidth}
            smallBoardCols={smallBoardCols}
            dimColor={dimColor}
          />
          {row < grid.length - 1 && (
            <Border
              type={isMajorLine(row, smallBoardRows) ? "majorRow" : "mid"}
              {...border}
            />
          )}
        </Fragment>
      ))}
      <Border type="bot" {...border} />
    </Box>
  );
};
