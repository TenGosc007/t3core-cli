import type { HumanOptions, SessionSnapshot } from "t3core";

import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import { getHistoryEntries, getHistoryPosition } from "@/features/Game/engine/history";
import { CLI_VARIANTS } from "@/features/Game/engine/types";

const playToSnapshot = async (
  options: HumanOptions,
  moves: number[],
): Promise<SessionSnapshot> => {
  const session = new TicTacToe(options);
  await session.start();
  for (const index of moves) await session.playMove(index);
  const snapshot = session.getSnapshot();
  session.dispose();
  return snapshot;
};

describe("getHistoryEntries", () => {
  it("lists every position in PvP, ending with the current one", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    expect(getHistoryEntries(snapshot)).toEqual([
      { ply: 0 },
      { ply: 1 },
      { ply: 2 },
      { ply: 3 },
    ]);
  });

  it("lists only the user's turns against the AI", async () => {
    const snapshot = await playToSnapshot(
      { mode: "singleplayer", humanSymbol: "O", ai: { seed: 1 } },
      [4],
    );

    const entries = getHistoryEntries(snapshot);

    expect(entries.map((entry) => entry.ply)).toEqual([0, 2]);
  });

  it("does not list the AI opening", async () => {
    const snapshot = await playToSnapshot(
      { mode: "singleplayer", humanSymbol: "X", ai: { seed: 1 } },
      [],
    );

    expect(getHistoryEntries(snapshot).map((entry) => entry.ply)).toEqual([1]);
  });
});

describe("getHistoryPosition", () => {
  it("replays earlier boards with one-based labels in empty cells", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    expect(getHistoryPosition(snapshot, 0).board).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getHistoryPosition(snapshot, 1).board).toEqual(["O", 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getHistoryPosition(snapshot, 2).board).toEqual(["O", 2, 3, 4, "X", 6, 7, 8, 9]);
    expect(Object.isFrozen(getHistoryPosition(snapshot, 2).board)).toBe(true);
  });

  it("returns the game itself for the current position", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    expect(getHistoryPosition(snapshot, snapshot.movesCount)).toBe(snapshot);
  });

  it("replays a large board", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp", variant: "gomoku-15x15" }, [112, 0]);

    const board = getHistoryPosition(snapshot, 1).board;
    expect(board).toHaveLength(225);
    expect(board[112]).toBe("O");
    expect(board[0]).toBe(1);
  });

  // Every position of whole games with fixed pseudo-random moves, so closed
  // small boards, free choices, vanished symbols and endings all occur.
  it.each(CLI_VARIANTS.filter((variant) => variant !== "gomoku-15x15"))(
    "shows every earlier position of %s as the game showed it",
    async (variant) => {
      for (const seed of [1, 2, 3]) {
        const session = new TicTacToe({ mode: "pvp", variant });
        await session.start();
        const played = [session.getSnapshot()];
        for (let turn = 1; turn <= 81; turn++) {
          const { legalMoves } = session.getSnapshot();
          const move = legalMoves[(turn * turn * 7 + seed * 13) % legalMoves.length];
          if (move === undefined) break;
          await session.playMove(move);
          played.push(session.getSnapshot());
        }
        const last = session.getSnapshot();
        session.dispose();

        for (const [ply, { board, moves, legalMoves, currentPlayer, gameStatus, ultimate, vanishing }] of played.slice(0, -1).entries()) {
          expect(getHistoryPosition(last, ply)).toEqual({
            board, moves, legalMoves, currentPlayer, gameStatus, ultimate, vanishing,
          });
        }
      }
    },
  );
});
