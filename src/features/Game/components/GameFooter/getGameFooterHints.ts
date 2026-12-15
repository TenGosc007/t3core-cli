/**
 * @param cellCount - Number of board cells; fields are numbered from 1.
 * @param canSelectFields - False in AI vs AI, where the user only watches.
 * @param exitHint - What `Esc` does: "esc Give up" in a running ranked game.
 */
export const getGameFooterHints = (
  cellCount: number,
  historyLength: number,
  isHistoryModeOn?: boolean,
  showHistory?: boolean,
  canSelectFields = true,
  exitHint = "esc Back",
) => {
  const isBrowsingHistory = Boolean(isHistoryModeOn && showHistory);

  const selectHint = isBrowsingHistory
    ? `Select a move to return to (0-${historyLength - 1})`
    : canSelectFields
      ? `Select the number of the field (1-${cellCount})`
      : null;

  const toggleHistoryHint =
    showHistory && historyLength > 1
      ? `h ${isHistoryModeOn ? "Hide" : "Show"} history`
      : null;

  const hints = [selectHint, toggleHistoryHint, exitHint].filter(
    (hint) => hint !== null,
  );

  const navigationHints = isBrowsingHistory
    ? ["↑↓ Navigate history", toggleHistoryHint, "Enter Select move"]
    : canSelectFields
      ? ["↑↓ Use arrow keys to navigate", toggleHistoryHint, "Enter to confirm\n"]
      : [toggleHistoryHint];

  const arrowNavHints = [...navigationHints, exitHint].filter(
    (hint) => hint !== null,
  );

  return { hints, arrowNavHints };
};
