import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import { CLI_VARIANTS, judgeMoves } from "@/features/Game/engine";

import { createRandom } from "../../../helpers/memoryNetwork";

describe("judgeMoves", () => {
  it("tells running, finished and illegal games apart", () => {
    expect(judgeMoves("classic-3x3", [])).toBe("running");
    expect(judgeMoves("classic-3x3", [0, 3, 1, 4])).toBe("running");
    expect(judgeMoves("classic-3x3", [0, 3, 1, 4, 2])).toBe("finished");
    expect(judgeMoves("classic-3x3", [0, 3, 1, 4, 2, 8])).toBe("illegal");
    expect(judgeMoves("classic-3x3", [0, 0])).toBe("illegal");
    expect(judgeMoves("classic-3x3", [9])).toBe("illegal");
  });

  it("does not report an unknown board as an illegal game", () => {
    // @ts-expect-error The command does not offer this board.
    expect(() => judgeMoves("classic-4x4", [])).toThrow("classic-4x4");
  });

  it.each(CLI_VARIANTS)("agrees with a t3core game on %s", async (variant) => {
    const random = createRandom(7);
    const game = new TicTacToe({ mode: "pvp", variant });
    await game.start();
    while (game.getSnapshot().phase === "human-turn") {
      const { legalMoves } = game.getSnapshot();
      await game.playMove(legalMoves[Math.floor(random() * legalMoves.length)] ?? 0);
      const { moves, gameStatus } = game.getSnapshot();
      // Random games on the vanishing boards get long; their end still counts.
      if (moves.length > 60 && gameStatus.status === "running") continue;
      expect(judgeMoves(variant, moves.map((move) => move.position))).toBe(
        gameStatus.status === "running" ? "running" : "finished",
      );
    }
    game.dispose();
  });
});
