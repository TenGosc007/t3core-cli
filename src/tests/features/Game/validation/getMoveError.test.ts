import type { PlayMoveResult } from "@/features/Game/engine/gameEngine";

import { describe, expect, it } from "vitest";

import { getMoveError } from "@/features/Game/validation/getMoveError";

const GAME = { vanishing: null, ultimate: null, currentPlayer: "O" } as const;

const rejected = (
  reason: Extract<PlayMoveResult, { status: "rejected" }>["reason"],
): PlayMoveResult => ({ status: "rejected", reason });

describe("getMoveError", () => {
  it("returns null for a successful move", () => {
    expect(getMoveError({ status: "success", value: undefined }, 0, GAME)).toBeNull();
  });

  it("returns null for an aborted move", () => {
    expect(getMoveError({ status: "aborted" }, 0, GAME)).toBeNull();
  });

  it("uses the 1-based field number for an occupied field", () => {
    expect(getMoveError(rejected("already_selected"), 2, GAME)).toBe(
      "Field 3 already selected",
    );
  });

  it("explains that the player's own vanishing symbol still holds its field", () => {
    const game = { ...GAME, vanishing: { O: 2, X: 5 }, currentPlayer: "O" } as const;
    const result = rejected("already_selected");

    expect(getMoveError(result, 2, game)).toBe(
      "Field 3 is taken until your move ends",
    );
    expect(getMoveError(result, 5, game)).toBe("Field 6 already selected");
  });

  it("names the small board to play in, or says that the field's has ended", () => {
    const boards = Array.from({ length: 9 }, () => null);
    expect(
      getMoveError(rejected("wrong_small_board"), 80, {
        ...GAME,
        ultimate: { activeBoard: 1, boards },
      }),
    ).toBe("Field 81 is not in the top center board");
    expect(
      getMoveError(rejected("small_board_closed"), 80, {
        ...GAME,
        ultimate: { activeBoard: null, boards },
      }),
    ).toBe("Field 81 is in a finished board");
  });

  it.each([
    ["invalid_index", "Field 5 does not exist"],
    ["not_started", "The game has not started yet"],
    ["paused", "The game is paused"],
    ["game_finished", "The game is over"],
    ["wrong_turn", "It is not your turn"],
    ["not_connected", "Not connected — wait for the connection"],
    ["move_limit", "The game is too long to go on online"],
    ["session_error", "The AI failed — restart the game"],
  ] as const)("describes %s", (reason, message) => {
    expect(getMoveError(rejected(reason), 4, GAME)).toBe(message);
  });

  it.each(["busy", "disposed"] as const)("ignores %s", (reason) => {
    expect(getMoveError(rejected(reason), 4, GAME)).toBeNull();
  });

  it("describes an AI failure", () => {
    const result: PlayMoveResult = {
      status: "error",
      error: { code: "ai_failed", message: "Search crashed" },
    };
    expect(getMoveError(result, 0, GAME)).toBe("AI error: Search crashed");
  });
});
