import type { HumanOptions, SessionSnapshot } from "t3core";

import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import { getHistoryBoard, getHistoryEntries } from "@/features/Game/engine/history";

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

describe("getHistoryBoard", () => {
  it("replays earlier boards with one-based labels in empty cells", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    expect(getHistoryBoard(snapshot, 0)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getHistoryBoard(snapshot, 1)).toEqual(["O", 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getHistoryBoard(snapshot, 2)).toEqual(["O", 2, 3, 4, "X", 6, 7, 8, 9]);
    expect(Object.isFrozen(getHistoryBoard(snapshot, 2))).toBe(true);
  });

  it("returns the game's own board for the current position", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    expect(getHistoryBoard(snapshot, snapshot.movesCount)).toBe(snapshot.board);
  });

  it("replays a large board", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp", variant: "gomoku-15x15" }, [112, 0]);

    const board = getHistoryBoard(snapshot, 1);
    expect(board).toHaveLength(225);
    expect(board[112]).toBe("O");
    expect(board[0]).toBe(1);
  });
});
