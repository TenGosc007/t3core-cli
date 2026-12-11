import type { PlayMoveResult } from "@/features/Game/engine/gameEngine";

import { describe, expect, it } from "vitest";

import { getMoveError } from "@/features/Game/validation/getMoveError";

const rejected = (
  reason: Extract<PlayMoveResult, { status: "rejected" }>["reason"],
): PlayMoveResult => ({ status: "rejected", reason });

describe("getMoveError", () => {
  it("returns null for a successful move", () => {
    expect(getMoveError({ status: "success", value: undefined }, 0)).toBeNull();
  });

  it("returns null for an aborted move", () => {
    expect(getMoveError({ status: "aborted" }, 0)).toBeNull();
  });

  it("uses the 1-based field number for an occupied field", () => {
    expect(getMoveError(rejected("already_selected"), 2)).toBe(
      "Field 3 already selected",
    );
  });

  it.each([
    ["illegal_move", "Field 5 cannot be selected"],
    ["invalid_index", "Field 5 does not exist"],
    ["not_started", "The game has not started yet"],
    ["paused", "The game is paused"],
    ["game_finished", "The game is over"],
    ["session_error", "The AI failed — restart the game"],
  ] as const)("describes %s", (reason, message) => {
    expect(getMoveError(rejected(reason), 4)).toBe(message);
  });

  it.each(["busy", "disposed"] as const)("ignores %s", (reason) => {
    expect(getMoveError(rejected(reason), 4)).toBeNull();
  });

  it("describes an AI failure", () => {
    const result: PlayMoveResult = {
      status: "error",
      error: { code: "ai_failed", message: "Search crashed" },
    };
    expect(getMoveError(result, 0)).toBe("AI error: Search crashed");
  });
});
