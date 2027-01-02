import { describe, expect, it } from "vitest";

import { getDisplayedPosition } from "@/features/Game/components/Board/boardAdapter";
import { getWinnerText } from "@/features/Game/components/GameStatus/getWinnerText";
import { getHistoryEntryLabel } from "@/features/Game/components/HistoryList/getHistoryEntryLabel";
import { getPlayerLabel } from "@/features/Game/components/PlayerPrompt/getPlayerLabel";
import { getPromptedPlayer } from "@/features/Game/components/PlayerPrompt/getPromptedPlayer";
import { createGameEngine } from "@/features/Game/engine/gameEngine";

const PVP = { mode: "pvp", humanSymbol: null } as const;
const AI_AS_X = { mode: "ai", humanSymbol: "X" } as const;
const AI_AS_O = { mode: "ai", humanSymbol: "O" } as const;
const AI_VS_AI = { mode: "aivsai", humanSymbol: null } as const;

describe("getPlayerLabel", () => {
  it("names both players 'Player' in PvP", () => {
    expect(getPlayerLabel("O", PVP)).toBe("Player");
    expect(getPlayerLabel("X", PVP)).toBe("Player");
  });

  it("names the user and the AI in AI mode", () => {
    expect(getPlayerLabel("X", AI_AS_X)).toBe("You");
    expect(getPlayerLabel("O", AI_AS_X)).toBe("AI");
  });

  it("names both players 'AI' in AI vs AI", () => {
    expect(getPlayerLabel("O", AI_VS_AI)).toBe("AI");
    expect(getPlayerLabel("X", AI_VS_AI)).toBe("AI");
  });
});

describe("getPromptedPlayer", () => {
  const aiTurn = {
    phase: "ai-thinking",
    currentPlayer: "X",
    humanSymbol: "O",
  } as const;

  it("keeps naming the user during a quick AI reply", () => {
    expect(getPromptedPlayer(aiTurn, false)).toBe("O");
  });

  it("names the AI once its thinking indicator is shown", () => {
    expect(getPromptedPlayer(aiTurn, true)).toBe("X");
  });

  it("names nobody once the game is won or drawn", () => {
    expect(
      getPromptedPlayer({ ...aiTurn, phase: "finished", currentPlayer: "O" }, false),
    ).toBeNull();
    expect(
      getPromptedPlayer({ phase: "finished", currentPlayer: "X", humanSymbol: null }, false),
    ).toBeNull();
  });

  it("names the current player outside the AI turn", () => {
    expect(
      getPromptedPlayer({ ...aiTurn, phase: "human-turn", currentPlayer: "O" }, false),
    ).toBe("O");
    expect(
      getPromptedPlayer({ phase: "human-turn", currentPlayer: "X", humanSymbol: null }, false),
    ).toBe("X");
  });
});

describe("getHistoryEntryLabel", () => {
  it("labels the empty board as the start", () => {
    expect(getHistoryEntryLabel({ ply: 0 }, false)).toBe(
      "Start",
    );
  });

  it("labels later positions by move number", () => {
    expect(getHistoryEntryLabel({ ply: 3 }, false)).toBe(
      "Move 3",
    );
  });

  it("marks the current position", () => {
    expect(getHistoryEntryLabel({ ply: 4 }, true)).toBe(
      "Move 4 (current)",
    );
  });
});

describe("getDisplayedPosition", () => {
  // A PvP game after O took the first cell, through the engine adapter.
  const playFirstMove = async () => {
    const engine = createGameEngine({ mode: "pvp", variant: "classic-3x3" });
    await engine.start();
    await engine.playMove(0);
    const game = engine.getSnapshot();
    engine.dispose();
    return game;
  };

  it("shows the game board outside history", async () => {
    const game = await playFirstMove();
    expect(getDisplayedPosition(game, null)).toBe(game);
  });

  it("previews the selected history position", async () => {
    const game = await playFirstMove();
    expect(getDisplayedPosition(game, 0).board).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("shows the game board for the current position", async () => {
    const game = await playFirstMove();
    expect(getDisplayedPosition(game, game.history.length - 1)).toBe(game);
  });

  it("falls back to the game board for a missing position", async () => {
    const game = await playFirstMove();
    expect(getDisplayedPosition(game, 5)).toBe(game);
  });
});

describe("getWinnerText", () => {
  it("names the winning player in PvP", () => {
    expect(getWinnerText("X", PVP)).toEqual({
      label: "Player",
      player: "X",
      symbol: "X",
      verb: "wins",
      ending: "! 🎉",
    });
  });

  it("congratulates the user against the AI", () => {
    expect(getWinnerText("O", AI_AS_O)).toEqual({
      label: "You",
      player: "O",
      symbol: "(O)",
      verb: "win",
      ending: "! 🎉",
    });
  });

  it("tells the user they lost when the AI wins", () => {
    expect(getWinnerText("X", AI_AS_O)).toEqual({
      label: "You",
      player: "O",
      symbol: "(O)",
      verb: "lose",
      ending: " 😞",
    });
  });

  it("names the winning AI in AI vs AI", () => {
    expect(getWinnerText("O", AI_VS_AI)).toEqual({
      label: "AI",
      player: "O",
      symbol: "(O)",
      verb: "wins",
      ending: "! 🎉",
    });
  });
});
