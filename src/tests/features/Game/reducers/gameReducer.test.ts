import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createInitialUIState,
  uiReducer,
  type UIState,
} from "@/features/Game/reducers/gameReducer";

const BOARD_3X3 = { rows: 3, columns: 3 };
const BOARD_5X5 = { rows: 5, columns: 5 };
const BOARD_7X7 = { rows: 7, columns: 7 };

vi.mock("@/services/settings", () => ({
  getArrowNavState: () => true,
}));

describe("gameReducer", () => {
  let initial: UIState;

  beforeEach(() => {
    initial = createInitialUIState(BOARD_3X3);
  });

  it("createInitialUIState returns correct defaults", () => {
    expect(initial).toEqual({
      selectedCell: 4,
      showInfo: false,
      historyMode: false,
      inputError: null,
      historySelectedIndex: 0,
      forfeitConfirming: false,
      afterGameView: "summary",
    });
  });

  it("SET_AFTER_GAME_VIEW switches the view, and keeps the state when it is shown", () => {
    const next = uiReducer(initial, { type: "SET_AFTER_GAME_VIEW", view: "records" });
    expect(next.afterGameView).toBe("records");
    expect(uiReducer(next, { type: "SET_AFTER_GAME_VIEW", view: "records" })).toBe(next);
  });

  it("RESET shows the summary first again", () => {
    const state: UIState = { ...initial, afterGameView: "board" };
    expect(uiReducer(state, { type: "RESET", board: BOARD_3X3 }).afterGameView).toBe("summary");
  });

  it("NAVIGATE moves selectedCell and clears error", () => {
    const state: UIState = { ...initial, inputError: "err" };
    const next = uiReducer(state, {
      type: "NAVIGATE",
      direction: "up",
      board: BOARD_3X3,
    });
    expect(next.selectedCell).toBe(1);
    expect(next.inputError).toBeNull();
  });

  it.each([
    [BOARD_3X3, 4],
    [BOARD_5X5, 12],
    [BOARD_7X7, 24],
  ])("starts the cursor in the center of %o", (board, center) => {
    expect(createInitialUIState(board).selectedCell).toBe(center);
  });

  it.each([
    ["up", 2, 22],
    ["down", 22, 2],
    ["left", 10, 14],
    ["right", 14, 10],
    ["right", 12, 13],
  ] as const)(
    "NAVIGATE %s from %i reaches %i on 5x5, wrapping at the edges",
    (direction, from, to) => {
      const next = uiReducer(
        { ...initial, selectedCell: from },
        { type: "NAVIGATE", direction, board: BOARD_5X5 },
      );
      expect(next.selectedCell).toBe(to);
    },
  );

  it("NAVIGATE wraps from the last row of a 7x7 board", () => {
    const next = uiReducer(
      { ...initial, selectedCell: 45 },
      { type: "NAVIGATE", direction: "down", board: BOARD_7X7 },
    );
    expect(next.selectedCell).toBe(3);
  });

  it("TOGGLE_INFO flips showInfo and clears error", () => {
    const next = uiReducer(
      { ...initial, inputError: "err" },
      { type: "TOGGLE_INFO" },
    );
    expect(next.showInfo).toBe(true);
    expect(next.inputError).toBeNull();
  });

  it("TOGGLE_HISTORY opens history at the current position", () => {
    const state: UIState = { ...initial, historySelectedIndex: 3 };
    const next = uiReducer(state, { type: "TOGGLE_HISTORY", count: 5 });
    expect(next.historyMode).toBe(true);
    expect(next.historySelectedIndex).toBe(4);
    expect(next.inputError).toBeNull();
  });

  it("TOGGLE_HISTORY closes history and resets index", () => {
    const state: UIState = {
      ...initial,
      historyMode: true,
      historySelectedIndex: 2,
    };
    const next = uiReducer(state, { type: "TOGGLE_HISTORY", count: 5 });
    expect(next.historyMode).toBe(false);
    expect(next.historySelectedIndex).toBe(0);
  });

  it("EXIT_HISTORY closes history and resets index", () => {
    const state: UIState = {
      ...initial,
      historyMode: true,
      historySelectedIndex: 2,
      inputError: "err",
    };
    const next = uiReducer(state, { type: "EXIT_HISTORY" });
    expect(next.historyMode).toBe(false);
    expect(next.historySelectedIndex).toBe(0);
    expect(next.inputError).toBeNull();
  });

  it("EXIT_HISTORY keeps history closed", () => {
    const next = uiReducer(initial, { type: "EXIT_HISTORY" });
    expect(next.historyMode).toBe(false);
  });

  it("NAVIGATE_HISTORY up wraps around", () => {
    const state: UIState = { ...initial, historySelectedIndex: 0 };
    const next = uiReducer(state, {
      type: "NAVIGATE_HISTORY",
      direction: "up",
      count: 3,
    });
    expect(next.historySelectedIndex).toBe(2);
  });

  it("NAVIGATE_HISTORY down increments", () => {
    const state: UIState = { ...initial, historySelectedIndex: 1 };
    const next = uiReducer(state, {
      type: "NAVIGATE_HISTORY",
      direction: "down",
      count: 3,
    });
    expect(next.historySelectedIndex).toBe(2);
  });

  it("NAVIGATE_HISTORY down wraps around", () => {
    const state: UIState = { ...initial, historySelectedIndex: 2 };
    const next = uiReducer(state, {
      type: "NAVIGATE_HISTORY",
      direction: "down",
      count: 3,
    });
    expect(next.historySelectedIndex).toBe(0);
  });

  it("SET_ERROR sets inputError", () => {
    const next = uiReducer(initial, { type: "SET_ERROR", error: "bad" });
    expect(next.inputError).toBe("bad");
  });

  it("SET_ERROR keeps the same state when the error does not change", () => {
    expect(uiReducer(initial, { type: "SET_ERROR", error: null })).toBe(initial);
  });

  it("RESET returns initial state", () => {
    const state: UIState = {
      ...initial,
      historyMode: true,
      inputError: "err",
      selectedCell: 0,
    };
    const next = uiReducer(state, { type: "RESET", board: BOARD_5X5 });
    expect(next).toEqual(createInitialUIState(BOARD_5X5));
  });

  it("unknown action returns state unchanged", () => {
    const next = uiReducer(initial, { type: "UNKNOWN" } as never);
    expect(next).toBe(initial);
  });
});

describe("MOVE_CURSOR", () => {
  it("moves the cursor to the given cell", () => {
    const state = createInitialUIState({ rows: 9, columns: 9 });
    const next = uiReducer(state, { type: "MOVE_CURSOR", cell: 13 });
    expect(next.selectedCell).toBe(13);
  });
});
