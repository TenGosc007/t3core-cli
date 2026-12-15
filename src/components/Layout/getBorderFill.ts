type BorderFill = {
  left: number;
  right: number;
};

/**
 * Splits the horizontal border line around a label so that the corners,
 * label and both fills always add up to exactly `columns`.
 *
 * `rightShare` is the fraction of the fill placed after the label; the left
 * side takes the remainder, so rounding never drops or adds a character.
 */
export const getBorderFill = (
  columns: number,
  labelLength: number,
  rightShare: number,
): BorderFill => {
  const total = Math.max(0, columns - labelLength - 2);
  const right = Math.floor(total * rightShare);

  return { left: total - right, right };
};
