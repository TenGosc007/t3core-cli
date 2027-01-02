import type {
  GameConfig,
  GameEngine,
  VariantId,
} from "@/features/Game/engine/gameEngine";

import { TicTacToe } from "t3core";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CLI_DIFFICULTIES,
  CLI_VARIANTS,
  DEFAULT_DIFFICULTY,
  DEFAULT_VARIANT,
  RANKED_LEVELS,
  RANKED_VARIANTS,
  createGameEngine,
  getHistoryPosition,
} from "@/features/Game/engine/gameEngine";
import { getRankedAI } from "@/features/Game/engine/rankedLevels";

const VARIANT = DEFAULT_VARIANT;
const PVP: GameConfig = { mode: "pvp", variant: VARIANT };
const AI_AS_O: GameConfig = {
  mode: "ai",
  variant: VARIANT,
  humanSymbol: "O",
  difficulty: "normal",
  seed: 1,
};
const AI_AS_X: GameConfig = { ...AI_AS_O, humanSymbol: "X" };
const AI_VS_AI: GameConfig = {
  mode: "aivsai",
  variant: VARIANT,
  difficulty: "normal",
  seed: 1,
};
const RANKED: GameConfig = {
  mode: "ranked",
  variant: "four-in-row-5x5",
  level: "challenger",
};
const MOVE_DELAY = 100;

const engines: GameEngine[] = [];

const createEngine = (config: GameConfig) => {
  const engine = createGameEngine(config, { moveDelayMs: MOVE_DELAY });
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
  vi.useRealTimers();
});

describe("CLI_DIFFICULTIES", () => {
  const alphabeta = TicTacToe.getCapabilities().aiEngines.find(
    (engine) => engine.id === "alphabeta",
  );

  it("lists t3core alpha-beta levels in their order", () => {
    const offered = alphabeta?.difficulties.filter((level) =>
      CLI_DIFFICULTIES.some((difficulty) => difficulty === level),
    );
    expect(offered).toEqual(CLI_DIFFICULTIES);
  });

  it("preselects the t3core default level", () => {
    expect(alphabeta?.defaultDifficulty).toBe(DEFAULT_DIFFICULTY);
  });

  it.each(CLI_DIFFICULTIES)("starts AI games at the %s level", async (difficulty) => {
    const ai = await createStartedEngine({ ...AI_AS_X, difficulty });
    const aivsai = createEngine({ ...AI_VS_AI, difficulty });

    expect(ai.getSnapshot().movesCount).toBe(1);
    expect(aivsai.getSnapshot().phase).toBe("idle");
  });
});

describe("CLI_VARIANTS", () => {
  // Name a new t3core variant here to leave it out on purpose.
  const NOT_OFFERED: readonly VariantId[] = [];

  it("lists every t3core variant in its order, except those left out", () => {
    const listed = TicTacToe.getVariants({ mode: "singleplayer" }).map(
      (variant) => variant.id,
    );
    expect(listed).toEqual(expect.arrayContaining([...NOT_OFFERED]));
    expect(CLI_VARIANTS).toEqual(
      listed.filter((id) => !NOT_OFFERED.includes(id)),
    );
  });

  it("preselects the t3core default variant", () => {
    expect(TicTacToe.getCapabilities().variant.id).toBe(DEFAULT_VARIANT);
  });

  it.each(CLI_VARIANTS)("plays every mode on %s", async (variant) => {
    const { rows, columns } = TicTacToe.getCapabilities({ variant }).variant;
    const pvp = await createStartedEngine({ ...PVP, variant });
    const ai = await createStartedEngine({ ...AI_AS_X, variant });
    const aivsai = createEngine({ ...AI_VS_AI, variant });

    for (const engine of [pvp, ai, aivsai]) {
      const snapshot = engine.getSnapshot();
      expect(snapshot.variant.id).toBe(variant);
      expect(snapshot.board).toHaveLength(rows * columns);
    }
    expect(ai.getSnapshot().movesCount).toBe(1);
  });

  it("ends a larger board in a draw while cells are still empty", async () => {
    // A t3core AI vs AI game; after these 16 moves nobody can make four.
    const engine = await createStartedEngine({
      ...PVP,
      variant: "four-in-row-5x5",
    });
    await playMoves(
      engine,
      [12, 8, 3, 18, 13, 11, 17, 7, 6, 9, 19, 1, 23, 21, 10, 15],
    );
    const { phase, gameStatus, board } = engine.getSnapshot();

    expect(phase).toBe("finished");
    expect(gameStatus.status).toBe("draw");
    expect(board.some((field) => typeof field === "number")).toBe(true);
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

    const snapshot = engine.getSnapshot();
    expect(snapshot.history.map((entry) => entry.ply)).toEqual([0, 1, 2, 3]);
    expect(getHistoryPosition(snapshot, 1).board[0]).toBe("O");
    expect(getHistoryPosition(snapshot, 2).board[4]).toBe("X");
  });

  it("undoes moves back to a history position", async () => {
    const engine = await createStartedEngine(PVP);
    await playMoves(engine, [0, 4, 8]);
    const previewed = getHistoryPosition(engine.getSnapshot(), 1).board;

    const result = engine.undoTo(1);

    const snapshot = engine.getSnapshot();
    expect(result.status).toBe("success");
    expect(snapshot.movesCount).toBe(1);
    expect(snapshot.board).toEqual(previewed);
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
      reason: "line",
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

describe("gameEngine — AI vs AI", () => {
  const useFakeTimers = () =>
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

  // Runs due timers and the AI steps they start.
  const waitMoves = (count: number) =>
    vi.advanceTimersByTimeAsync(MOVE_DELAY * count);

  const moves = (engine: GameEngine) => engine.getSnapshot().movesCount;

  it("waits for start before the first move", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);

    await waitMoves(3);

    const snapshot = engine.getSnapshot();
    expect(snapshot.mode).toBe("aivsai");
    expect(snapshot.phase).toBe("idle");
    expect(snapshot.humanSymbol).toBeNull();
    expect(snapshot.canPlay).toBe(false);
  });

  it("plays one move per delay after start", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);

    expect(await engine.start()).toEqual({
      status: "success",
      value: undefined,
    });
    await vi.advanceTimersByTimeAsync(MOVE_DELAY - 1);
    expect(moves(engine)).toBe(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(moves(engine)).toBe(1);

    await waitMoves(1);
    expect(moves(engine)).toBe(2);
  });

  it("plays the game to the end", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();

    await waitMoves(10);

    expect(engine.getSnapshot().phase).toBe("finished");
    expect(engine.getSnapshot().gameStatus.status).not.toBe("running");
  });

  it("refuses user moves", async () => {
    const engine = createEngine(AI_VS_AI);

    expect(await engine.playMove(0)).toEqual({
      status: "rejected",
      reason: "wrong_turn",
    });
  });

  it("pauses on stop and resumes on start", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();
    await waitMoves(1);

    engine.stop();
    await waitMoves(3);
    expect(engine.getSnapshot().phase).toBe("paused");
    expect(moves(engine)).toBe(1);

    void engine.start();
    await waitMoves(1);
    expect(moves(engine)).toBe(2);
  });

  it("keeps playing after restart", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();
    await waitMoves(10);

    await engine.restart();
    expect(moves(engine)).toBe(0);

    await waitMoves(1);
    expect(moves(engine)).toBe(1);
  });

  it("continues from a position chosen in the history", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();
    await waitMoves(10);

    expect(engine.undoTo(2).status).toBe("success");
    expect(moves(engine)).toBe(2);

    await waitMoves(1);
    expect(moves(engine)).toBe(3);
  });

  it("keeps the pace when the current position is chosen", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();
    await waitMoves(1);

    expect(engine.undoTo(1).status).toBe("success");
    await vi.advanceTimersByTimeAsync(MOVE_DELAY - 1);
    expect(moves(engine)).toBe(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(moves(engine)).toBe(2);
  });

  it("makes no more moves after dispose", async () => {
    useFakeTimers();
    const engine = createEngine(AI_VS_AI);
    void engine.start();

    engine.dispose();
    await waitMoves(3);

    expect(engine.getSnapshot().phase).toBe("disposed");
    expect(moves(engine)).toBe(0);
    expect(await engine.start()).toEqual({
      status: "rejected",
      reason: "disposed",
    });
  });
});

describe("gameEngine — Ranked", () => {
  it("plays as an AI game in which the user starts with O", async () => {
    const engine = await createStartedEngine(RANKED);

    const snapshot = engine.getSnapshot();
    expect(snapshot.mode).toBe("ai");
    expect(snapshot.ranked).toEqual({ level: "challenger" });
    expect(snapshot.humanSymbol).toBe("O");
    expect(snapshot.currentPlayer).toBe("O");
    expect(snapshot.movesCount).toBe(0);
    expect(snapshot.phase).toBe("human-turn");
  });

  it("marks only ranked games as ranked", async () => {
    for (const config of [PVP, AI_AS_O, AI_VS_AI]) {
      expect(createEngine(config).getSnapshot().ranked).toBeNull();
    }
  });

  it("describes each player's engine with the same object for the whole game", async () => {
    const pvp = await createStartedEngine(PVP);
    expect(pvp.getSnapshot().players).toEqual({ O: null, X: null });

    const ai = await createStartedEngine(AI_AS_X);
    const players = ai.getSnapshot().players;
    expect(players.X).toBeNull();
    expect(players.O).toMatchObject({ engine: "alphabeta", difficulty: "normal" });
    await playUserMoves(ai, 1);
    expect(ai.getSnapshot().players).toBe(players);

    const aivsai = createEngine(AI_VS_AI);
    const both = aivsai.getSnapshot().players;
    expect([both.O?.engine, both.X?.engine]).toEqual(["alphabeta", "alphabeta"]);
  });

  it("times only ranked games, so only they report the turn's time", async () => {
    const engine = await createStartedEngine(RANKED);
    expect(engine.getSnapshot().timed).toBe(true);
    expect(engine.getTurnElapsedMs()).toEqual(expect.any(Number));

    for (const config of [PVP, AI_AS_O, AI_VS_AI]) {
      const untimed = await createStartedEngine(config);
      expect(untimed.getSnapshot().timed).toBe(false);
      expect(untimed.getTurnElapsedMs()).toBeNull();
    }
  });

  it("cannot pause or undo, so the measured time stays honest", async () => {
    const engine = await createStartedEngine(RANKED);
    await engine.playMove(12);

    expect(engine.stop()).toEqual({ status: "rejected", reason: "disabled" });
    expect(engine.undoTo(0)).toEqual({ status: "rejected", reason: "disabled" });
    expect(engine.getSnapshot()).toMatchObject({ movesCount: 2, phase: "human-turn" });
  });

  it("keeps the game when started again, as after a StrictMode remount", async () => {
    const engine = await createStartedEngine(RANKED);
    await engine.playMove(12);

    expect(engine.stop().status).toBe("rejected");
    expect((await engine.start()).status).toBe("success");
    expect(engine.getSnapshot().movesCount).toBe(2);
  });

  it("starts over with the user to move after a restart", async () => {
    const engine = await createStartedEngine(RANKED);
    await engine.playMove(12);

    await engine.restart();

    expect(engine.getSnapshot()).toMatchObject({
      movesCount: 0,
      currentPlayer: "O",
      phase: "human-turn",
      ranked: { level: "challenger" },
    });
  });

  it.each(RANKED_VARIANTS.flatMap((variant) => RANKED_LEVELS.map((level) => [variant, level] as const)))(
    "starts %s at the %s level",
    async (variant, level) => {
      const engine = await createStartedEngine({ mode: "ranked", variant, level });
      expect(engine.getSnapshot()).toMatchObject({ phase: "human-turn", error: null });
    },
  );
});

describe("getRankedAI", () => {
  it("plays Challenger at the hard preset", () => {
    for (const variant of RANKED_VARIANTS) {
      expect(getRankedAI("challenger", variant)).toEqual({
        engine: "alphabeta",
        difficulty: "hard",
      });
    }
  });

  it.each(RANKED_VARIANTS)(
    "plays Master on %s with custom values t3core accepts",
    (variant) => {
      const ai = getRankedAI("master", variant);
      const limits = TicTacToe.getCapabilities({ variant }).aiEngines.find(
        (engine) => engine.id === "alphabeta",
      )?.customParameters;

      expect(ai).toMatchObject({ engine: "alphabeta", difficulty: "custom" });
      expect(ai).not.toHaveProperty("seed");
      const custom = ai.difficulty === "custom" ? ai.custom : undefined;
      expect(custom?.maxDepth).toBeGreaterThanOrEqual(limits?.maxDepth?.min ?? Infinity);
      expect(custom?.maxDepth).toBeLessThanOrEqual(limits?.maxDepth?.max ?? -Infinity);
      expect(custom?.mistakeRate).toBeGreaterThan(0);
    },
  );
});

describe("small boards", () => {
  const ULTIMATE: GameConfig = { mode: "pvp", variant: "ultimate-9x9" };
  // O wins the center board on its top row; X's last move points back to it.
  const CENTER_WON = [30, 10, 31, 13, 32, 16];

  it("names the board to play in and refuses the others", async () => {
    const engine = await createStartedEngine(ULTIMATE);
    expect(engine.getSnapshot().ultimate?.activeBoard).toBeNull();
    expect(engine.getSnapshot().legalMoves).toHaveLength(81);

    await playMoves(engine, [30]);
    expect(engine.getSnapshot().ultimate?.activeBoard).toBe(0);
    expect(engine.getSnapshot().legalMoves).toEqual([0, 1, 2, 9, 10, 11, 18, 19, 20]);
    expect(await engine.playMove(80)).toEqual({ status: "rejected", reason: "wrong_small_board" });
  });

  it("closes a won board and then allows any open one", async () => {
    const engine = await createStartedEngine(ULTIMATE);
    await playMoves(engine, CENTER_WON);
    const { ultimate, legalMoves } = engine.getSnapshot();
    expect(ultimate?.activeBoard).toBeNull();
    expect(ultimate?.boards[4]).toBe("O");
    expect(legalMoves).not.toContain(39);
    expect(await engine.playMove(39)).toEqual({ status: "rejected", reason: "small_board_closed" });

    expect(engine.undoTo(4).status).toBe("success");
    expect(engine.getSnapshot().ultimate).toMatchObject({ activeBoard: 4 });
    expect(engine.getSnapshot().ultimate?.boards[4]).toBeNull();
  });

  it("plays a whole AI vs AI game", async () => {
    const engine = createGameEngine({ ...AI_VS_AI, variant: "ultimate-9x9" }, { moveDelayMs: 0 });
    engines.push(engine);
    await engine.start();
    await vi.waitFor(() => expect(engine.getSnapshot().phase).toBe("finished"));
    expect(engine.getSnapshot().legalMoves).toEqual([]);
  });
});

describe("vanishing symbols", () => {
  const VANISHING: GameConfig = { mode: "pvp", variant: "vanishing-3x3" };
  // O keeps 1, 2 and 6; X keeps 4, 5 and 3 (1-based), with O to move.
  const FULL_HANDS = [0, 3, 1, 4, 5, 2];

  it("names each player's next symbol to vanish and removes it", async () => {
    const engine = await createStartedEngine(VANISHING);
    expect(engine.getSnapshot().vanishing).toEqual({ O: null, X: null });

    await playMoves(engine, FULL_HANDS);
    expect(engine.getSnapshot().vanishing).toEqual({ O: 0, X: 3 });

    await playMoves(engine, [6]);
    const { board, vanishing, movesCount } = engine.getSnapshot();
    expect(board[0]).toBe(1);
    expect(vanishing).toEqual({ O: 1, X: 3 });
    expect(movesCount).toBe(7);
  });

  it("refuses the field of the player's own vanishing symbol", async () => {
    const engine = await createStartedEngine(VANISHING);
    await playMoves(engine, FULL_HANDS);
    expect(await engine.playMove(0)).toEqual({
      status: "rejected",
      reason: "already_selected",
    });
  });

  it("previews and restores a position with a symbol that has vanished", async () => {
    const engine = await createStartedEngine(VANISHING);
    await playMoves(engine, FULL_HANDS);
    const { board: before, vanishing } = engine.getSnapshot();
    await playMoves(engine, [6]);

    const preview = getHistoryPosition(engine.getSnapshot(), 6);
    expect(preview.board).toEqual(before);
    expect(preview.vanishing).toEqual(vanishing);
    expect(engine.undoTo(6).status).toBe("success");
    expect(engine.getSnapshot().board).toEqual(before);
    expect(engine.getSnapshot().vanishing).toEqual({ O: 0, X: 3 });
  });

  it("ends in a draw when a position occurs for the third time", async () => {
    const engine = await createStartedEngine(VANISHING);
    const cycle = [0, 3, 7, 6, 5, 2, 1, 8];
    await playMoves(engine, [...cycle, ...cycle, ...cycle.slice(0, 6)]);
    const { phase, gameStatus, vanishing } = engine.getSnapshot();
    expect(phase).toBe("finished");
    expect(gameStatus.status).toBe("draw");
    expect(vanishing).toEqual({ O: null, X: null });
  });

  it.each(["vanishing-3x3", "vanishing-5x5", "vanishing-7x7"] as const)(
    "plays a whole AI vs AI game on %s",
    async (variant) => {
      const engine = createGameEngine({ ...AI_VS_AI, variant }, { moveDelayMs: 0 });
      engines.push(engine);
      await engine.start();
      await vi.waitFor(() =>
        expect(engine.getSnapshot().phase).toBe("finished"),
      );
    },
  );
});
