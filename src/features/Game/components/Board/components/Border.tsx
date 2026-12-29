import { Text } from "ink";
import { memo } from "react";

import { BORDER_CHARS, isMajorLine } from "../constants";

type Props = {
  type: keyof typeof BORDER_CHARS;
  cols: number;
  /** Width of a cell label; a cell adds a space or bracket on each side. */
  labelWidth: number;
  /** Columns of a small board, or null on a single board. */
  smallBoardCols: number | null;
};

export const Border = memo(({ type, cols, labelWidth, smallBoardCols }: Props) => {
  const { left, dash, mid, major, right } = BORDER_CHARS[type];
  const cell = dash.repeat(labelWidth + 2);
  const line = Array.from({ length: cols }, (_, col) => {
    if (col === cols - 1) return cell + right;
    return cell + (isMajorLine(col, smallBoardCols) ? major : mid);
  });

  return (
    <Text color="gray">
      {left}
      {line.join("")}
    </Text>
  );
});
