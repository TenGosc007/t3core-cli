import type { AfterGameView } from "@/features/Game/reducers/gameReducer";

/** What decides which of the game screen's key handlers may read keys. */
type InputState = {
  /** A ranked game is running: `q`/`Esc` ask before giving it up. */
  canForfeit: boolean;
  /** The give-up question was asked; it counts only while giving up can. */
  forfeitConfirming: boolean;
  /** The narrow-terminal error replaced the game. */
  isStopped: boolean;
  isGameOver: boolean;
  arrowNav: boolean;
  isHistoryModeOn: boolean;
  isSummaryShown: boolean;
  /** The ranked name prompt reads every key. */
  isPromptOpen: boolean;
  /** A top-10 result waits for its name, so `q`/`Esc` must not leave. */
  isHoldingLeave: boolean;
};

/**
 * Which handlers are active. Ink gives every key to every active handler,
 * so each one is on only where no other handler owns its keys: the name
 * prompt and the narrow-terminal error take the keyboard, and with arrow
 * keys `useArrowNavInput` reads `h` and `i` itself.
 */
export const getActiveInputs = (state: InputState) => {
  const isFree = !state.isStopped && !state.isPromptOpen;
  const forfeit = state.canForfeit && !state.isStopped;
  const isForfeitOpen = forfeit && state.forfeitConfirming;
  return {
    forfeit,
    /** The give-up question is shown and owns the keyboard. */
    isForfeitOpen,
    goBack: state.isStopped || (!state.canForfeit && !state.isHoldingLeave),
    arrowNav: isFree && !isForfeitOpen,
    afterGameViews: isFree && state.isSummaryShown,
    gameEndKeys:
      isFree && !state.arrowNav && state.isGameOver && !state.isHistoryModeOn,
  };
};

type EndFooterState = {
  /** A ranked game ended, so Enter goes through the play-again gate. */
  isRankedEnd: boolean;
  isPromptOpen: boolean;
  isHoldingLeave: boolean;
  isPlayAgainUnlocked: boolean;
  confirmPlayAgain: () => void;
  restart: () => void;
};

/** The footer after a game: its message, whether Enter works, and what it does. */
export const getEndFooterProps = ({
  isRankedEnd,
  isPromptOpen,
  isHoldingLeave,
  isPlayAgainUnlocked,
  confirmPlayAgain,
  restart,
}: EndFooterState) => {
  if (!isRankedEnd) return { onRestart: restart };
  return {
    endMessage: isPromptOpen
      ? "Enter: save the record · Esc: skip"
      : isHoldingLeave
        ? "Top 10! Name your record in the summary"
        : undefined,
    isEndActive: !isPromptOpen,
    isEndReady: isPlayAgainUnlocked,
    onRestart: confirmPlayAgain,
  };
};

/** The view shown in the board's place, once a ranked game's summary appears. */
export const getAfterGameView = (
  isSummaryShown: boolean,
  view: AfterGameView,
): AfterGameView | null => (isSummaryShown ? view : null);
