import type { VariantDescriptor } from "../engine/gameEngine";

import { getArrowNavState } from "@/services/settings";

import { NO_SELECTION } from "../constants/gameConstants";

export type Direction = "up" | "down" | "left" | "right";

/** Views after a ranked game, in the order `←` and `→` move through them. */
export const AFTER_GAME_VIEWS = ["board", "summary", "records"] as const;

export type AfterGameView = (typeof AFTER_GAME_VIEWS)[number];

/** Board size of the game, from its variant. */
export type BoardDimensions = Pick<VariantDescriptor, "rows" | "columns">;

export type UIState = {
  selectedCell: number;
  showInfo: boolean;
  historyMode: boolean;
  inputError: string | null;
  historySelectedIndex: number;
  /** The question whether to give up a ranked game is open. */
  forfeitConfirming: boolean;
  /**
   * The view in the board's place once a ranked game's summary appears: the
   * board, the summary or the records.
   */
  afterGameView: AfterGameView;
};

export type UIAction =
  | { type: "NAVIGATE"; direction: Direction; board: BoardDimensions }
  /** Moves the cursor to a cell the game chose; see `getCursorTarget`. */
  | { type: "MOVE_CURSOR"; cell: number }
  | { type: "NAVIGATE_HISTORY"; direction: Direction; count: number }
  | { type: "TOGGLE_INFO" }
  /** `count` is the number of history entries; the last one is current. */
  | { type: "TOGGLE_HISTORY"; count: number }
  | { type: "EXIT_HISTORY" }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "SET_FORFEIT_CONFIRM"; confirming: boolean }
  | { type: "SET_AFTER_GAME_VIEW"; view: AfterGameView }
  | { type: "RESET"; board: BoardDimensions };

/** The center cell, where arrow-key navigation starts. */
const getCenterCell = ({ rows, columns }: BoardDimensions): number =>
  Math.floor(rows / 2) * columns + Math.floor(columns / 2);

export const createInitialUIState = (board: BoardDimensions): UIState => ({
  selectedCell: getArrowNavState() ? getCenterCell(board) : NO_SELECTION,
  showInfo: false,
  historyMode: false,
  inputError: null,
  historySelectedIndex: 0,
  forfeitConfirming: false,
  afterGameView: "summary",
});

// Moves the cursor one cell, wrapping around at the edges of the board.
const navigate = (
  current: number,
  direction: Direction,
  { rows, columns }: BoardDimensions,
): number => {
  const row = Math.floor(current / columns);
  const col = current % columns;

  switch (direction) {
    case "up":
      return ((row - 1 + rows) % rows) * columns + col;
    case "down":
      return ((row + 1) % rows) * columns + col;
    case "left":
      return row * columns + ((col - 1 + columns) % columns);
    case "right":
      return row * columns + ((col + 1) % columns);
  }
};

export const uiReducer = (state: UIState, action: UIAction): UIState => {
  switch (action.type) {
    case "NAVIGATE":
      return {
        ...state,
        selectedCell: navigate(
          state.selectedCell,
          action.direction,
          action.board,
        ),
        inputError: null,
      };

    case "MOVE_CURSOR":
      return { ...state, selectedCell: action.cell };

    case "TOGGLE_INFO":
      return { ...state, showInfo: !state.showInfo, inputError: null };

    // Opening history selects the current position, so the board stays put
    // until the user moves back.
    case "TOGGLE_HISTORY":
      return {
        ...state,
        historyMode: !state.historyMode,
        inputError: null,
        historySelectedIndex: state.historyMode
          ? 0
          : Math.max(action.count - 1, 0),
      };

    case "EXIT_HISTORY":
      return {
        ...state,
        historyMode: false,
        inputError: null,
        historySelectedIndex: 0,
      };

    case "NAVIGATE_HISTORY": {
      const { direction, count } = action;
      if (direction !== "up" && direction !== "down") return state;
      const next =
        direction === "up"
          ? (state.historySelectedIndex - 1 + count) % count
          : (state.historySelectedIndex + 1) % count;
      return { ...state, historySelectedIndex: next };
    }

    case "SET_ERROR":
      // Keep the same state when nothing changes, so clearing an empty error
      // after every move does not render the game screen again.
      return state.inputError === action.error
        ? state
        : { ...state, inputError: action.error };

    case "SET_FORFEIT_CONFIRM":
      return state.forfeitConfirming === action.confirming
        ? state
        : { ...state, forfeitConfirming: action.confirming };

    case "SET_AFTER_GAME_VIEW":
      return state.afterGameView === action.view
        ? state
        : { ...state, afterGameView: action.view };

    case "RESET":
      return createInitialUIState(action.board);

    default:
      return state;
  }
};
