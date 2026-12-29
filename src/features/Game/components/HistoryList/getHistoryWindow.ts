/**
 * Most entries shown at once. A longer list scrolls, because it would
 * otherwise push the board out of the terminal.
 */
const MAX_VISIBLE_ENTRIES = 7;

/** The shown part of the history: entries from `start` up to, not including, `end`. */
type HistoryWindow = { start: number; end: number };

/** Keeps the selected entry in the middle, except near the ends of the list. */
export const getHistoryWindow = (
  count: number,
  selectedIndex: number,
): HistoryWindow => {
  const lastStart = Math.max(count - MAX_VISIBLE_ENTRIES, 0);
  const centered = selectedIndex - Math.floor(MAX_VISIBLE_ENTRIES / 2);
  const start = Math.min(Math.max(centered, 0), lastStart);
  return { start, end: Math.min(start + MAX_VISIBLE_ENTRIES, count) };
};

/**
 * The line above or below the shown entries, such as "↑ 12 more". With typed
 * input it also names their numbers, `first` to `last`, because they can be
 * typed without being shown. A space when nothing is hidden on that side, so
 * the list keeps its height while it scrolls.
 */
export const getHiddenEntriesText = (
  arrow: "↑" | "↓",
  first: number,
  last: number,
  arrowNav: boolean,
): string => {
  const hidden = last - first + 1;
  if (hidden <= 0) return " ";
  const text = `${arrow} ${hidden} more`;
  if (arrowNav) return text;
  return first === last ? `${text} (${first})` : `${text} (${first}-${last})`;
};
