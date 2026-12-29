import type { CellViewModel } from "../boardAdapter";

import { Box, Text } from "ink";
import { Fragment, memo } from "react";

import { isSameRow } from "../boardAdapter";
import { isMajorLine, SEPARATORS } from "../constants";
import { BoardItem } from "./BoardItem";

type BoardRowProps = {
  cells: CellViewModel[];
  labelWidth: number;
  /** Columns of a small board, or null on a single board. */
  smallBoardCols: number | null;
  dimColor?: boolean;
};

const Separator = ({ type = "mid" }: { type?: keyof typeof SEPARATORS }) => (
  <Text color="gray">{SEPARATORS[type]}</Text>
);

export const BoardRow = memo(
  ({ cells, labelWidth, smallBoardCols, dimColor }: BoardRowProps) => {
    return (
      <Box>
        <Separator />
        {cells.map((cell, i) => (
          <Fragment key={cell.index}>
            <BoardItem cell={cell} labelWidth={labelWidth} dimColor={dimColor} />
            {i < cells.length - 1 && (
              <Separator type={isMajorLine(i, smallBoardCols) ? "major" : "mid"} />
            )}
          </Fragment>
        ))}
        <Separator />
      </Box>
    );
  },
  (previous, next) =>
    previous.labelWidth === next.labelWidth &&
    previous.smallBoardCols === next.smallBoardCols &&
    previous.dimColor === next.dimColor &&
    isSameRow(previous.cells, next.cells),
);
