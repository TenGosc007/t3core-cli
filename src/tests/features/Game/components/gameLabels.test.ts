import { describe, expect, it } from "vitest";

import { getDisplayedBoard } from "@/features/Game/components/Board/boardAdapter";
import { getWinnerText } from "@/features/Game/components/GameStatus/getWinnerText";
import { getHistoryEntryLabel } from "@/features/Game/components/HistoryList/getHistoryEntryLabel";
import { getPlayerLabel } from "@/features/Game/components/PlayerPrompt/getPlayerLabel";
import { getPromptedPlayer } from "@/features/Game/components/PlayerPrompt/getPromptedPlayer";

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
  const empty = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]);

  it("labels the empty board as the start", () => {
    expect(getHistoryEntryLabel({ ply: 0, board: empty }, false)).toBe(
      "Start",
    );
  });

  it("labels later positions by move number", () => {
    expect(getHistoryEntryLabel({ ply: 3, board: empty }, false)).toBe(
      "Move 3",
    );
  });

  it("marks the current position", () => {
    expect(getHistoryEntryLabel({ ply: 4, board: empty }, true)).toBe(
      "Move 4 (current)",
    );
  });
});

describe("getDisplayedBoard", () => {
  const start = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const current = Object.freeze(["O", 2, 3, 4, 5, 6, 7, 8, 9] as const);
  const game = {
    board: current,
    history: [
      { ply: 0, board: start },
      { ply: 1, board: current },
    ],
  };

  it("shows the game board outside history", () => {
    expect(getDisplayedBoard(game, null)).toBe(current);
  });

  it("previews the selected history position", () => {
    expect(getDisplayedBoard(game, 0)).toBe(start);
  });

  it("falls back to the game board for a missing position", () => {
    expect(getDisplayedBoard(game, 5)).toBe(current);
  });
});

describe("getWinnerText", () => {
  it("names the winning player in PvP", () => {
    expect(getWinnerText("X", PVP)).toEqual({
      label: "Player",
      symbol: "X",
      verb: "wins",
    });
  });

  it("congratulates the user against the AI", () => {
    expect(getWinnerText("O", AI_AS_O)).toEqual({
      label: "You",
      symbol: "(O)",
      verb: "win",
    });
  });

  it("names the AI when it wins", () => {
    expect(getWinnerText("X", AI_AS_O)).toEqual({
      label: "AI",
      symbol: "(X)",
      verb: "wins",
    });
  });

  it("names the winning AI in AI vs AI", () => {
    expect(getWinnerText("O", AI_VS_AI)).toEqual({
      label: "AI",
      symbol: "(O)",
      verb: "wins",
    });
  });
});
