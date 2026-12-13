import { Text } from "ink";
import { memo, useMemo } from "react";

import { BORDER_CHARS } from "../constants";

type BorderType = "top" | "mid" | "bot";

type Props = {
  type: BorderType;
  cols: number;
  /** Width of a cell label; a cell adds a space or bracket on each side. */
  labelWidth: number;
};

export const Border = memo(({ type, cols, labelWidth }: Props) => {
  const chars = BORDER_CHARS[type];
  const dash = "─".repeat(labelWidth + 2);

  const middleChars = useMemo(
    () =>
      Array(cols - 1)
        .fill(dash)
        .map((v, i) => (
          <Text key={i}>
            {v}
            {chars.mid}
          </Text>
        )),
    [cols, chars.mid, dash],
  );

  return (
    <Text color="gray">
      {chars.left}
      {middleChars}
      {dash}
      {chars.right}
    </Text>
  );
});
