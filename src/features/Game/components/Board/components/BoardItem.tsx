import type { CellViewModel } from "../boardAdapter";

import { Text } from "ink";
import { memo } from "react";

import { SYMBOL_COLORS } from "../../../constants/gameConstants";
import { formatCell, isSameCell } from "../boardAdapter";

type BoardItemProps = {
  cell: CellViewModel;
  /** Width of the widest label on the board, so cells line up. */
  labelWidth: number;
  dimColor?: boolean;
};

// Empty cells hold numeric labels; occupied cells hold O or X. Brackets
// mark the selection even when it is not highlighted.
const getColor = ({ isHighlighted, value }: CellViewModel) => {
  if (isHighlighted) {
    return "yellow";
  }
  if (typeof value === "string") {
    return SYMBOL_COLORS[value];
  }
  return "gray";
};

export const BoardItem = memo(
  ({ cell, labelWidth, dimColor: isDim }: BoardItemProps) => {
    const isBold = cell.isHighlighted || typeof cell.value === "string";

    return (
      <Text
        bold={isBold}
        color={getColor(cell)}
        dimColor={isDim}
        inverse={cell.isWinning}
      >
        {formatCell(cell, labelWidth)}
      </Text>
    );
  },
  (previous, next) =>
    previous.labelWidth === next.labelWidth &&
    previous.dimColor === next.dimColor &&
    isSameCell(previous.cell, next.cell),
);
