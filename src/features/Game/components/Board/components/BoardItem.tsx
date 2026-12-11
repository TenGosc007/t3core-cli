import type { CellViewModel } from "../boardAdapter";

import { Text } from "ink";
import { memo } from "react";

import { SYMBOL_COLORS } from "../../../constants/gameConstants";

type BoardItemProps = {
  cell: CellViewModel;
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

export const BoardItem = memo(({ cell, dimColor: isDim }: BoardItemProps) => {
  const isBold = cell.isHighlighted || typeof cell.value === "string";
  const color = getColor(cell);
  const content = cell.isSelected ? `[${cell.value}]` : ` ${cell.value} `;

  return (
    <Text
      bold={isBold}
      color={color}
      dimColor={isDim}
      inverse={cell.isWinning}
    >
      {content}
    </Text>
  );
});
