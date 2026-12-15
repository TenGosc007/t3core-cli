import type { RankedLevel } from "@/features/Game/engine/types";

import { Box, Text } from "ink";
import { Fragment } from "react";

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
  <Box flexWrap="wrap">
    {RECORD_CATEGORIES.map((category, i) => {
      const label = `${i + 1} ${category.boardLabel} ${levelIcons[category.level]}`;
      return (
        <Fragment key={category.key}>
          {i > 0 && <Text dimColor> · </Text>}
          {i === index ? (
            <Text bold color="cyan">
              [ {label} ]
            </Text>
          ) : (
            <Text dimColor>{label}</Text>
          )}
        </Fragment>
      );
    })}
  </Box>
);
