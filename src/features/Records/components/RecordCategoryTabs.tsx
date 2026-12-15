import type { RankedLevel } from "@/features/Game/engine/types";

import { Box, Text } from "ink";

import { RECORD_CATEGORIES } from "../constants/recordCategories";

type Props = {
  /** The shown category, in `RECORD_CATEGORIES`. */
  index: number;
  /** The icon of each level, such as "👑". */
  levelIcons: Record<RankedLevel, string>;
};

/**
 * Every records table with its number for typed input, such as `3 7×7 🔥`;
 * the shown one is in brackets.
 */
export const RecordCategoryTabs = ({ index, levelIcons }: Props) => (
  // Spaces, not separators, between the tables, so a narrow window wraps the
  // row without starting a line with a separator.
  <Box flexWrap="wrap" columnGap={2}>
    {RECORD_CATEGORIES.map((category, i) => {
      const label = `${i + 1} ${category.boardLabel} ${levelIcons[category.level]}`;
      return i === index ? (
        <Text key={category.key} bold color="cyan">
          [ {label} ]
        </Text>
      ) : (
        <Text key={category.key} dimColor>
          {label}
        </Text>
      );
    })}
  </Box>
);
