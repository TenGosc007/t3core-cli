import type { GameEngine } from "@/features/Game/engine/gameEngine";

import { afterEach, describe, expect, it, vi } from "vitest";

import { createGameEngine } from "@/features/Game/engine/gameEngine";

import { controlledAI } from "../../../helpers/controlledAI";

// The AI answers with the first free cell, so the user can win on purpose.
vi.mock("t3core", async (importOriginal) =>
  (await import("../../../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

const engines: GameEngine[] = [];

const createStartedRanked = async () => {
  const engine = createGameEngine({
    mode: "ranked",
    variant: "four-in-row-5x5",
    level: "master",
  });
  engines.push(engine);
  await engine.start();
  return engine;
};

/** Plays the user's moves; the AI answers each one that does not end the game. */
const play = async (engine: GameEngine, moves: number[]) => {
  for (const index of moves) {
    const result = engine.playMove(index);
    if (engine.getSnapshot().phase === "ai-thinking") {
      await vi.waitFor(() => expect(controlledAI.pendingCount()).toBe(1));
      controlledAI.respond();
    }
    await result;
  }
};

afterEach(() => {
  engines.splice(0).forEach((engine) => engine.dispose());
  controlledAI.reset();
});

describe("rankedSummary", () => {
  it("is null while the game runs", async () => {
    const engine = await createStartedRanked();
    await play(engine, [10]);

    expect(engine.getSnapshot().rankedSummary).toBeNull();
  });

  it("reports a win from the user's side", async () => {
    const engine = await createStartedRanked();
    // The AI fills row 1 from the left; the user completes row 3 first.
    await play(engine, [10, 11, 12, 13]);

    expect(engine.getSnapshot().rankedSummary).toMatchObject({
      outcome: "win",
      variant: "four-in-row-5x5",
      level: "master",
      category: "four-in-row-5x5/master-v1",
      winLength: 4,
      humanMoves: 4,
      aiMoves: 3,
      occupiedCells: 7,
      totalCells: 25,
      verified: true,
    });
    const summary = engine.getSnapshot().rankedSummary;
    expect(summary?.gameTimeMs).toBeGreaterThanOrEqual(0);
    expect(summary?.playerTimeMs).toBeGreaterThanOrEqual(0);
  });

  it("reports a loss when the AI completes its row", async () => {
    const engine = await createStartedRanked();
    await play(engine, [24, 22, 15, 13]);

    expect(engine.getSnapshot().rankedSummary).toMatchObject({
      outcome: "loss",
      humanMoves: 4,
      aiMoves: 4,
    });
  });

  it("keeps the same summary when the finished game is disposed", async () => {
    const engine = await createStartedRanked();
    await play(engine, [10, 11, 12, 13]);
    const summary = engine.getSnapshot().rankedSummary;

    engine.dispose();

    expect(engine.getSnapshot().phase).toBe("disposed");
    expect(engine.getSnapshot().rankedSummary).toBe(summary);
  });

  it("clears the summary when the game starts over", async () => {
    const engine = await createStartedRanked();
    await play(engine, [10, 11, 12, 13]);

    await engine.restart();

    expect(engine.getSnapshot().rankedSummary).toBeNull();
  });

  it("is never set outside Ranked", async () => {
    const engine = createGameEngine({
      mode: "ai",
      variant: "four-in-row-5x5",
      humanSymbol: "O",
      difficulty: "easy",
    });
    engines.push(engine);
    await engine.start();
    await play(engine, [10, 11, 12, 13]);

    expect(engine.getSnapshot().phase).toBe("finished");
    expect(engine.getSnapshot().rankedSummary).toBeNull();
  });
});
