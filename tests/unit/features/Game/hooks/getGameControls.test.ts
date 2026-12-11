import { describe, expect, it } from "vitest";

import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";

describe("getGameControls", () => {
  it("lets the user play and open history during a human game", () => {
    expect(getGameControls({ mode: "ai", phase: "human-turn" }, true)).toEqual({
      isGameOver: false,
      canSelectFields: true,
      canShowHistory: true,
    });
  });

  it.each(["finished", "error"] as const)("ends play when %s", (phase) => {
    expect(getGameControls({ mode: "pvp", phase }, true).isGameOver).toBe(true);
  });

  it("only lets the user watch AI vs AI until it ends", () => {
    expect(getGameControls({ mode: "aivsai", phase: "ai-ready" }, true)).toEqual({
      isGameOver: false,
      canSelectFields: false,
      canShowHistory: false,
    });
  });

  it("offers AI vs AI history once the game has ended", () => {
    expect(
      getGameControls({ mode: "aivsai", phase: "finished" }, true).canShowHistory,
    ).toBe(true);
  });

  it("never offers history when it is disabled", () => {
    expect(
      getGameControls({ mode: "pvp", phase: "human-turn" }, false)
        .canShowHistory,
    ).toBe(false);
  });
});
