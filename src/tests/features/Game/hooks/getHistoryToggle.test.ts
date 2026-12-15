import { describe, expect, it } from "vitest";

import { getHistoryToggle } from "@/features/Game/hooks/useGameViewModel/getHistoryToggle";

const state = {
  showHistory: true,
  isHistoryModeOn: false,
  phase: "human-turn",
  historyLength: 3,
  isAutoPlay: false,
  isRanked: false,
} as const;

describe("getHistoryToggle", () => {
  it("toggles history when there are earlier moves", () => {
    expect(getHistoryToggle(state)).toEqual({ type: "toggle" });
  });

  it("refuses in Ranked, even when history is enabled", () => {
    expect(getHistoryToggle({ ...state, isRanked: true })).toEqual({
      type: "error",
      error: "History is not available in Ranked",
    });
  });

  it("refuses when history is disabled in settings", () => {
    expect(getHistoryToggle({ ...state, showHistory: false })).toEqual({
      type: "error",
      error: "History is disabled",
    });
  });

  it("refuses to open history while the AI is thinking", () => {
    expect(getHistoryToggle({ ...state, phase: "ai-thinking" })).toEqual({
      type: "error",
      error: "Wait for the AI move",
    });
  });

  it("closes history even while the AI is thinking", () => {
    expect(
      getHistoryToggle({
        ...state,
        isHistoryModeOn: true,
        phase: "ai-thinking",
      }),
    ).toEqual({ type: "toggle" });
  });

  it("refuses when only the start is recorded", () => {
    expect(getHistoryToggle({ ...state, historyLength: 1 })).toEqual({
      type: "error",
      error: "No moves to view",
    });
  });

  it("waits for the end of an AI vs AI game", () => {
    expect(
      getHistoryToggle({ ...state, isAutoPlay: true, phase: "ai-ready" }),
    ).toEqual({ type: "error", error: "Wait for the game to end" });
  });

  it.each(["finished", "error"] as const)(
    "opens AI vs AI history once the game is %s",
    (phase) => {
      expect(getHistoryToggle({ ...state, isAutoPlay: true, phase })).toEqual({
        type: "toggle",
      });
    },
  );
});
