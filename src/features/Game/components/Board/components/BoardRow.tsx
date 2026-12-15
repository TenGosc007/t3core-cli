import type { CellViewModel } from "../boardAdapter";

import { Box, Text } from "ink";
import { Fragment, memo } from "react";

import { isSameRow } from "../boardAdapter";
import { BoardItem } from "./BoardItem";

type BoardRowProps = {
  cells: CellViewModel[];
  labelWidth: number;
  dimColor?: boolean;
};

const Separator = () => <Text color="gray">│</Text>;

export const BoardRow = memo(
  ({ cells, labelWidth, dimColor }: BoardRowProps) => {
    return (
      <Box>
        <Separator />
        {cells.map((cell, i) => (
          <Fragment key={cell.index}>
            <BoardItem cell={cell} labelWidth={labelWidth} dimColor={dimColor} />
            {i < cells.length - 1 && <Separator />}
          </Fragment>
        ))}
        <Separator />
      </Box>
    );
  },
  (previous, next) =>
    previous.labelWidth === next.labelWidth &&
    previous.dimColor === next.dimColor &&
    isSameRow(previous.cells, next.cells),
);
