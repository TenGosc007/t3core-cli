import { describe, expect, it } from "vitest";

import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";

describe("getGameControls", () => {
  it("lets the user play and open history during a human game", () => {
    expect(getGameControls({ mode: "ai", phase: "human-turn", ranked: null }, true)).toEqual({
      isGameOver: false,
      canSelectFields: true,
      canShowHistory: true,
      canForfeit: false,
    });
  });

  it.each(["finished", "error"] as const)("ends play when %s", (phase) => {
    expect(getGameControls({ mode: "pvp", phase, ranked: null }, true).isGameOver).toBe(true);
  });

  it("only lets the user watch AI vs AI until it ends", () => {
    expect(getGameControls({ mode: "aivsai", phase: "ai-ready", ranked: null }, true)).toEqual({
      isGameOver: false,
      canSelectFields: false,
      canShowHistory: false,
      canForfeit: false,
    });
  });

  it("offers AI vs AI history once the game has ended", () => {
    expect(
      getGameControls({ mode: "aivsai", phase: "finished", ranked: null }, true).canShowHistory,
    ).toBe(true);
  });

  it("never offers history when it is disabled", () => {
    expect(
      getGameControls({ mode: "pvp", phase: "human-turn", ranked: null }, false)
        .canShowHistory,
    ).toBe(false);
  });

  describe("in Ranked", () => {
    const ranked = { level: "master" } as const;

    it("never offers history and lets the user give up while it runs", () => {
      expect(
        getGameControls({ mode: "ai", phase: "human-turn", ranked }, true),
      ).toEqual({
        isGameOver: false,
        canSelectFields: true,
        canShowHistory: false,
        canForfeit: true,
      });
    });

    it.each(["finished", "error"] as const)(
      "no longer asks to give up once the game is %s",
      (phase) => {
        expect(
          getGameControls({ mode: "ai", phase, ranked }, true).canForfeit,
        ).toBe(false);
      },
    );
  });
});
