import { describe, expect, it } from "vitest";

import { getTurnClock } from "@/features/Game/components/TurnClock/getTurnClock";

const timed = { timed: true, movesCount: 4 } as const;

describe("getTurnClock", () => {
  it("hides the clock in a game that is not timed", () => {
    expect(getTurnClock({ ...timed, timed: false, phase: "human-turn" }, false)).toBeNull();
    expect(getTurnClock({ ...timed, timed: false, phase: "ai-thinking" }, true)).toBeNull();
  });

  it("times the user's turn", () => {
    expect(getTurnClock({ ...timed, phase: "human-turn" }, false)).toEqual({
      turn: 4,
      ticking: true,
    });
  });

  it("keeps the user's last time while a quick AI reply keeps the user's prompt", () => {
    // The user's move made it 5 moves; the clock still belongs to turn 4.
    expect(getTurnClock({ ...timed, movesCount: 5, phase: "ai-thinking" }, false)).toEqual({
      turn: 4,
      ticking: false,
    });
  });

  it("times the AI's turn once its thinking indicator shows", () => {
    expect(getTurnClock({ ...timed, movesCount: 5, phase: "ai-thinking" }, true)).toEqual({
      turn: 5,
      ticking: true,
    });
  });

  it.each(["idle", "finished", "error", "disposed"] as const)(
    "hides the clock in the %s phase",
    (phase) => {
      expect(getTurnClock({ ...timed, phase }, false)).toBeNull();
    },
  );
});
