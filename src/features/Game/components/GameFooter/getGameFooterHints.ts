import { BOARD_LENGTH } from "../../constants/gameConstants";

export const getGameFooterHints = (
  historyLength: number,
  isHistoryModeOn?: boolean,
  showHistory?: boolean,
) => {
  const selectHint =
    isHistoryModeOn && showHistory
      ? `Select a move to return to (0-${historyLength - 1})`
      : `Select the number of the field (1-${BOARD_LENGTH})`;

  const toggleHistoryHint =
    showHistory && historyLength > 1
      ? `h ${isHistoryModeOn ? "Hide" : "Show"} history`
      : null;

  const exitHint = "esc Back";

  const hints = [
    selectHint,
    ...(toggleHistoryHint ? [toggleHistoryHint] : []),
    exitHint,
  ];

  const arrowNavHints =
    isHistoryModeOn && showHistory
      ? [
          "↑↓ Navigate history",
          ...(toggleHistoryHint ? [toggleHistoryHint] : []),
          "Enter Select move",
          exitHint,
        ]
      : [
          "↑↓ Use arrow keys to navigate",
          ...(toggleHistoryHint ? [toggleHistoryHint] : []),
          "Enter to confirm\n",
          exitHint,
        ];

  return { hints, arrowNavHints };
};
