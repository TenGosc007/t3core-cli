import { describe, expect, it } from "vitest";

import { getHistoryToggle } from "@/features/Game/hooks/useGameViewModel/getHistoryToggle";

const state = {
  showHistory: true,
  isHistoryModeOn: false,
  phase: "human-turn",
  historyLength: 3,
} as const;

describe("getHistoryToggle", () => {
  it("toggles history when there are earlier moves", () => {
    expect(getHistoryToggle(state)).toEqual({ type: "toggle" });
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
});
