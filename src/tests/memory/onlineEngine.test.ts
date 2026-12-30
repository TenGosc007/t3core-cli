import type { OnlineLink } from "@/features/Game/engine";

import { expect, it, vi } from "vitest";

import { createOnlineEngine } from "@/features/Game/engine";

import { controlledAI } from "../helpers/controlledAI";
import { countRetained } from "../helpers/memory";

vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

it("an online game keeps only its current session, and none once disposed", async () => {
  let moves: readonly number[] = [];
  let notify = () => {};
  const link: OnlineLink = {
    subscribe: (callback) => {
      notify = callback;
      return () => {
        notify = () => {};
      };
    },
    getState: () => ({
      connection: "online",
      isOpen: true,
      game: {
        gameId: 1,
        variant: "gomoku-15x15",
        localSymbol: "O",
        moves,
        ending: null,
        opponent: "online",
        canClaimAbsence: false,
        rematch: { local: false, opponent: false },
      },
    }),
    playMove: () => "played",
    offerRematch: () => {},
  };
  // The engine lives only in here, while the room behind the link stays.
  const playGame = async () => {
    const engine = createOnlineEngine(link);
    await engine.start();
    for (let cell = 0; cell < 20; cell += 1) {
      // Every second cell, so nobody completes a line.
      moves = [...moves, cell * 2];
      notify();
    }
    expect(engine.getSnapshot().movesCount).toBe(20);
    expect(controlledAI.sessions().length).toBeGreaterThan(20);
    await vi.waitFor(async () =>
      expect(await countRetained(controlledAI.sessions(), { deadlineMs: 0 })).toBe(1),
    );
    engine.dispose();
  };

  await playGame();
  expect(await countRetained(controlledAI.sessions())).toBe(0);
  expect(link.getState().game.moves).toHaveLength(20);
  controlledAI.reset();
});
