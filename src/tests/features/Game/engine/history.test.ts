import type { HumanOptions, SessionSnapshot } from "t3core";

import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import { getHistoryEntries } from "@/features/Game/engine/history";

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

    const entries = getHistoryEntries(snapshot);

    expect(entries.map((entry) => entry.ply)).toEqual([0, 1, 2, 3]);
    expect(entries[entries.length - 1].board).toBe(snapshot.board);
  });

  it("replays earlier boards with one-based labels in empty cells", async () => {
    const snapshot = await playToSnapshot({ mode: "pvp" }, [0, 4, 8]);

    const [empty, afterFirst, afterSecond] = getHistoryEntries(snapshot);

    expect(empty.board).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(afterFirst.board).toEqual(["O", 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(afterSecond.board).toEqual(["O", 2, 3, 4, "X", 6, 7, 8, 9]);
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
