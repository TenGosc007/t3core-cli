import type { CellViewModel } from "../boardAdapter";

import { Text } from "ink";
import { memo } from "react";

import { formatCell, getCellStyle, isSameCell } from "../boardAdapter";

type BoardItemProps = {
  cell: CellViewModel;
  /** Width of the widest label on the board, so cells line up. */
  labelWidth: number;
  dimColor?: boolean;
};

export const BoardItem = memo(
  ({ cell, labelWidth, dimColor: isDim = false }: BoardItemProps) => (
    <Text {...getCellStyle(cell, isDim)}>{formatCell(cell, labelWidth)}</Text>
  ),
  (previous, next) =>
    previous.labelWidth === next.labelWidth &&
    previous.dimColor === next.dimColor &&
    isSameCell(previous.cell, next.cell),
);
