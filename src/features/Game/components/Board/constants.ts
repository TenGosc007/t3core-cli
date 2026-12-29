/**
 * Frame characters of each horizontal line. `mid` stands between two cells
 * and `major` between two small boards; `majorRow` is the line between rows of
 * small boards. Every character is one column wide, so a board with small
 * boards is as wide as one without them.
 */
export const BORDER_CHARS = {
  top: { left: "┌", dash: "─", mid: "┬", major: "╥", right: "┐" },
  mid: { left: "├", dash: "─", mid: "┼", major: "╫", right: "┤" },
  majorRow: { left: "╞", dash: "═", mid: "╪", major: "╬", right: "╡" },
  bot: { left: "└", dash: "─", mid: "┴", major: "╨", right: "┘" },
} as const;

/** Between two cells of a row, and between two small boards. */
export const SEPARATORS = { mid: "│", major: "║" } as const;

/**
 * Whether the line after the cell or row at `index` separates small boards of
 * `size` cells; never on a single board, whose size is null.
 */
export const isMajorLine = (index: number, size: number | null): boolean =>
  size !== null && (index + 1) % size === 0;
