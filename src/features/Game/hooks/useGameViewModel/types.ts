import type { AfterGameView, Direction } from "../../reducers/gameReducer";

/** UI commands; asynchronous game actions run in the background. */
export type GameCommands = {
  makeMove: (index: number) => void;
  /** Returns to the history entry at `entryIndex` and closes history. */
  resumeFromHistory: (entryIndex: number) => void;
  navigate: (direction: Direction) => void;
  navigateHistory: (direction: Direction) => void;
  toggleInfo: () => void;
  toggleHistory: () => void;
  /** Opens or closes the question whether to give up a ranked game. */
  setForfeitConfirm: (confirming: boolean) => void;
  /** Shows the board, the summary or the records after a ranked game. */
  setAfterGameView: (view: AfterGameView) => void;
  restart: () => void;
};
