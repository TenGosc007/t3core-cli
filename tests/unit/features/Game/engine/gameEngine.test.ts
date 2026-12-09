import type { GameConfig, GameEngine } from "@/features/Game/engine/gameEngine";

import { afterEach, describe, expect, it } from "vitest";

import {
  createGameConfig,
  createGameEngine,
} from "@/features/Game/engine/gameEngine";

const PVP: GameConfig = { mode: "pvp" };
const AI_AS_O: GameConfig = {
  mode: "ai",
  humanSymbol: "O",
  difficulty: "normal",
  seed: 1,
};
const AI_AS_X: GameConfig = { ...AI_AS_O, humanSymbol: "X" };

const engines: GameEngine[] = [];

const createEngine = (config: GameConfig) => {
  const engine = createGameEngine(config);
  engines.push(engine);
  return engine;
};

const createStartedEngine = async (config: GameConfig) => {
  const engine = createEngine(config);
  await engine.start();
  return engine;
};

const playMoves = async (engine: GameEngine, moves: number[]) => {
  for (const index of moves) await engine.playMove(index);
};

// Plays the first legal cell until the user's turn ends the game or the
// requested number of user moves has been made.
const playUserMoves = async (engine: GameEngine, count: number) => {
  for (let i = 0; i < count; i++) {
    const { board, canPlay } = engine.getSnapshot();
    if (!canPlay) return;
    const index = board.findIndex((field) => typeof field === "number");
    await engine.playMove(index);
  }
};

const plies = (engine: GameEngine) =>
  engine.getSnapshot().history.map((entry) => entry.ply);

afterEach(() => {
  engines.splice(0).forEach((engine) => engine.dispose());
});

describe("createGameConfig", () => {
  it("creates a PvP config", () => {
    expect(createGameConfig("pvp")).toEqual({ mode: "pvp" });
  });

  it("lets the user play O against a normal AI by default", () => {
    expect(createGameConfig("ai")).toEqual({
      mode: "ai",
      humanSymbol: "O",
      difficulty: "normal",
    });
  });
});

describe("gameEngine — PvP", () => {
  it("is idle with an empty board until started", () => {
    const snapshot = createEngine(PVP).getSnapshot();

    expect(snapshot.mode).toBe("pvp");
    expect(snapshot.phase).toBe("idle");
    expect(snapshot.canPlay).toBe(false);
    expect(snapshot.humanSymbol).toBeNull();
    expect(snapshot.movesCount).toBe(0);
    expect(snapshot.board.every((field) => typeof field === "number")).toBe(
      true,
    );
    expect(snapshot.history.map((entry) => entry.ply)).toEqual([0]);
  });

  it("rejects moves before start", async () => {
    const result = await createEngine(PVP).playMove(0);
    expect(result).toEqual({ status: "rejected", reason: "not_started" });
  });

  it("lets O move first after start", async () => {
    const engine = await createStartedEngine(PVP);
    expect(engine.getSnapshot().phase).toBe("human-turn");
    expect(engine.getSnapshot().currentPlayer).toBe("O");

    const result = await engine.playMove(4);

    expect(result.status).toBe("success");
    expect(engine.getSnapshot().board[4]).toBe("O");
    expect(engine.getSnapshot().currentPlayer).toBe("X");
    expect(engine.getSnapshot().movesCount).toBe(1);
  });

  it("rejects an occupied field", async () => {
    const engine = await createStartedEngine(PVP);
    await engine.playMove(0);

    const result = await engine.playMove(0);

    expect(result).toEqual({ status: "rejected", reason: "already_selected" });
  });

  it("returns a stable snapshot until the game changes", async () => {
    const engine = await createStartedEngine(PVP);
    const before = engine.getSnapshot();
    expect(engine.getSnapshot()).toBe(before);

    await engine.playMove(0);

    expect(engine.getSnapshot()).not.toBe(before);
  });

  it("notifies subscribers about changes", async () => {
    const engine = await createStartedEngine(PVP);
    let calls = 0;
    const unsubscribe = engine.subscribe(() => calls++);

    await engine.playMove(0);
    unsubscribe();
    await engine.playMove(1);

    expect(calls).toBe(1);
  });

  it("records every position in the history", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4, 8]);

    const { history } = engine.getSnapshot();
    expect(history.map((entry) => entry.ply)).toEqual([0, 1, 2, 3]);
    expect(history[1].board[0]).toBe("O");
    expect(history[2].board[4]).toBe("X");
  });

  it("undoes moves back to a history position", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4, 8]);
    const target = engine.getSnapshot().history[1];

    const result = engine.undoTo(1);

    const snapshot = engine.getSnapshot();
    expect(result.status).toBe("success");
    expect(snapshot.movesCount).toBe(1);
    expect(snapshot.board).toEqual(target.board);
    expect(snapshot.currentPlayer).toBe("X");
    expect(plies(engine)).toEqual([0, 1]);
  });

  it("keeps the game unchanged when the current position is chosen", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4]);
    const before = engine.getSnapshot();

    const result = engine.undoTo(2);

    expect(result.status).toBe("success");
    expect(engine.getSnapshot()).toBe(before);
  });

  it("refuses a position that is not in the history", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4]);

    const result = engine.undoTo(5);

    expect(result).toEqual({
      status: "rejected",
      reason: "invalid_undo_target",
    });
    expect(engine.getSnapshot().movesCount).toBe(2);
  });

  it("finishes with a win and rejects further moves", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 3, 1, 4, 2]);

    const snapshot = engine.getSnapshot();
    expect(snapshot.phase).toBe("finished");
    expect(snapshot.gameStatus).toEqual({
      status: "win",
      winner: "O",
      lines: [[0, 1, 2]],
    });
    expect(await engine.playMove(5)).toEqual({
      status: "rejected",
      reason: "game_finished",
    });
  });

  it("can undo from a finished game", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 3, 1, 4, 2]);

    engine.undoTo(4);

    expect(engine.getSnapshot().phase).toBe("human-turn");
    expect(engine.getSnapshot().movesCount).toBe(4);
  });

  it("restart clears the board and the history", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4]);

    await engine.restart();

    expect(engine.getSnapshot().movesCount).toBe(0);
    expect(engine.getSnapshot().phase).toBe("human-turn");
    expect(plies(engine)).toEqual([0]);
  });

  it("refuses actions after dispose", async () => {
    const engine = await createStartedEngine(PVP);

    engine.dispose();

    expect(engine.getSnapshot().phase).toBe("disposed");
    expect(await engine.playMove(0)).toEqual({
      status: "rejected",
      reason: "disposed",
    });
  });
});

describe("gameEngine — AI", () => {
  it("answers each user move", async () => {
    const engine = await createStartedEngine(AI_AS_O);

    const result = await engine.playMove(4);

    const snapshot = engine.getSnapshot();
    expect(result.status).toBe("success");
    expect(snapshot.mode).toBe("ai");
    expect(snapshot.humanSymbol).toBe("O");
    expect(snapshot.movesCount).toBe(2);
    expect(snapshot.phase).toBe("human-turn");
    expect(snapshot.board.filter((field) => field === "X")).toHaveLength(1);
  });

  it("shows the AI as thinking while it moves", async () => {
    const engine = await createStartedEngine(AI_AS_O);
    const phases: string[] = [];
    engine.subscribe(() => phases.push(engine.getSnapshot().phase));

    await engine.playMove(4);

    expect(phases).toEqual(["ai-thinking", "human-turn"]);
  });

  it("rejects a move made while the AI is thinking", async () => {
    const engine = await createStartedEngine(AI_AS_O);

    const [first, second] = await Promise.all([
      engine.playMove(0),
      engine.playMove(1),
    ]);

    expect(first.status).toBe("success");
    expect(second).toEqual({ status: "rejected", reason: "busy" });
  });

  it("lists only positions where it is the user's turn", async () => {
    const engine = await createStartedEngine(AI_AS_O);
    await playUserMoves(engine, 2);

    expect(plies(engine)).toEqual([0, 2, 4]);
  });

  it("undoes the user's move together with the AI reply", async () => {
    const engine = await createStartedEngine(AI_AS_O);
    await playUserMoves(engine, 2);

    const result = engine.undoTo(2);

    expect(result.status).toBe("success");
    expect(engine.getSnapshot().movesCount).toBe(2);
    expect(engine.getSnapshot().phase).toBe("human-turn");
  });

  it("opens with the AI when the user plays X", async () => {
    const engine = await createStartedEngine(AI_AS_X);

    const snapshot = engine.getSnapshot();
    expect(snapshot.movesCount).toBe(1);
    expect(snapshot.currentPlayer).toBe("X");
    expect(snapshot.phase).toBe("human-turn");
    // The AI opening cannot be undone, so the empty board is not listed.
    expect(plies(engine)).toEqual([1]);
  });

  it("cannot undo the AI opening", async () => {
    const engine = await createStartedEngine(AI_AS_X);

    const result = engine.undoTo(0);

    expect(result).toEqual({ status: "rejected", reason: "no_history" });
    expect(engine.getSnapshot().movesCount).toBe(1);
  });
});
