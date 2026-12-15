import type { Key } from "ink";

/**
 * The category `←` or `→` switches to, wrapping around at both ends, or null
 * for another key.
 */
export const getNextCategoryIndex = (
  index: number,
  count: number,
  key: Pick<Key, "leftArrow" | "rightArrow">,
): number | null => {
  if (key.leftArrow) return (index - 1 + count) % count;
  if (key.rightArrow) return (index + 1) % count;
  return null;
};
