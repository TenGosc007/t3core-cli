import type {
  GameConfig,
  GameMode,
  GameSnapshot,
  RankedGame,
  PlayMoveResult,
  RestartResult,
  StartResult,
  StopResult,
  UndoToResult,
} from "./types";
import type {
  AIDifficulty,
  AivsAiOptions,
  HumanOptions,
  SessionSnapshot,
} from "t3core";

import { TicTacToe } from "t3core";

import { getHistoryEntries } from "./history";
import { getRankedAI } from "./rankedLevels";
import { GAME_MODE, RANKED_MODE } from "./types";

export * from "./types";
export { getHistoryBoard } from "./history";

/** Pause before each AI-vs-AI move, so the user can follow the game. */
const AI_VS_AI_MOVE_DELAY_MS = 600;

/** Adapter over a t3core session; the only game API the UI uses. */
export type GameEngine = {
  subscribe: (callback: () => void) => () => void;
  getSnapshot: () => GameSnapshot;
  start: () => Promise<StartResult>;
  /**
   * Plays the user's move. Against the AI the result arrives only after the
   * AI's reply, while snapshots show `ai-thinking`; read the current state
   * when it arrives, not the state from when the move was made.
   */
  playMove: (index: number) => Promise<PlayMoveResult>;
  restart: () => Promise<RestartResult>;
  /**
   * Pauses the game and cancels pending AI work; `start()` resumes it. A
   * ranked game cannot pause: it refuses with `disabled` and keeps running.
   */
  stop: () => StopResult;
  /**
   * Returns to the position after `ply` moves, taken from `history`.
   * Choosing the current position changes nothing.
   */
  undoTo: (ply: number) => UndoToResult;
  dispose: () => void;
};

type AivsAiConfig = Extract<GameConfig, { mode: typeof GAME_MODE.aivsai }>;
type HumanConfig = Exclude<GameConfig, AivsAiConfig>;

const toAIConfig = (difficulty: AIDifficulty, seed: number | undefined) => ({
  engine: "alphabeta" as const,
  difficulty,
  seed,
});

// CLI modes map onto t3core session modes; "ai" becomes "singleplayer".
// A ranked game is a timed singleplayer game, which t3core allows only
// without undo and pause; the user plays O, so the user starts.
const toSessionOptions = (config: HumanConfig): HumanOptions => {
  switch (config.mode) {
    case GAME_MODE.pvp:
      return { mode: "pvp", variant: config.variant };
    case GAME_MODE.ai:
      return {
        mode: "singleplayer",
        variant: config.variant,
        humanSymbol: config.humanSymbol,
        ai: toAIConfig(config.difficulty, config.seed),
      };
    case RANKED_MODE:
      return {
        mode: "singleplayer",
        variant: config.variant,
        humanSymbol: "O",
        ai: getRankedAI(config.level, config.variant),
        undo: false,
        pause: false,
        timing: true,
      };
  }
};

/** How the UI sees a game: its mode and, in Ranked, the level. */
type SnapshotContext = {
  mode: GameMode;
  ranked: RankedGame | null;
};

const toSnapshotContext = (config: GameConfig): SnapshotContext =>
  config.mode === RANKED_MODE
    ? { mode: GAME_MODE.ai, ranked: { level: config.level } }
    : { mode: config.mode, ranked: null };

const toAivsAiOptions = ({
  variant,
  difficulty,
  seed,
}: AivsAiConfig): AivsAiOptions => ({
  mode: "aivsai",
  variant,
  aiPlayers: [
    toAIConfig(difficulty, seed),
    toAIConfig(difficulty, seed === undefined ? undefined : seed + 1),
  ],
});

const toGameSnapshot = (
  { mode, ranked }: SnapshotContext,
  session: SessionSnapshot,
): GameSnapshot => ({
  mode,
  ranked,
  phase: session.phase,
  variant: session.variant,
  board: session.board,
  currentPlayer: session.currentPlayer,
  gameStatus: session.gameStatus,
  humanSymbol: session.humanSymbol,
  canPlay: session.canPlay,
  movesCount: session.movesCount,
  moves: session.moves,
  error: session.error,
  history: getHistoryEntries(session),
});

type SnapshotSource = {
  getSnapshot: () => SessionSnapshot;
};

// Derives the UI snapshot once per session snapshot to keep it stable.
const createSnapshotReader = (
  context: SnapshotContext,
  session: SnapshotSource,
) => {
  let source = session.getSnapshot();
  let snapshot = toGameSnapshot(context, source);

  return (): GameSnapshot => {
    const next = session.getSnapshot();
    if (next === source) return snapshot;

    source = next;
    snapshot = toGameSnapshot(context, next);
    return snapshot;
  };
};

const NOT_HUMAN_TURN: PlayMoveResult = {
  status: "rejected",
  reason: "illegal_move",
};

const START_OK: StartResult = { status: "success", value: undefined };
const DISPOSED: StartResult = { status: "rejected", reason: "disposed" };

const createHumanEngine = (
  config: HumanConfig,
): GameEngine => {
  const session = new TicTacToe(toSessionOptions(config));

  return {
    subscribe: session.subscribe,
    getSnapshot: createSnapshotReader(toSnapshotContext(config), session),
    start: () => session.start(),
    playMove: (index) => session.playMove(index),
    restart: () => session.restart(),
    stop: () => session.stop(),
    undoTo: (ply) => session.undoTo(ply),
    dispose: () => session.dispose(),
  };
};

// AI vs AI has no human turns: start() runs the game with a pause before
// each move. Once started, restart() and undoTo() keep it playing: t3core
// returns to ai-ready after them, so this follows its "Keep AI vs AI running
// after restart and undo" recipe in docs/game-modes.md.
const createAivsAiEngine = (
  config: AivsAiConfig,
  moveDelayMs: number,
): GameEngine => {
  const session = new TicTacToe(toAivsAiOptions(config));
  let isPlaying = false;

  // A run already in progress refuses a second one with "busy", so moves
  // never overlap; the result is read from the snapshot.
  const run = () => {
    void session.run({ moveDelayMs });
  };

  return {
    subscribe: session.subscribe,
    getSnapshot: createSnapshotReader(toSnapshotContext(config), session),
    start: () => {
      if (session.getSnapshot().phase === "disposed") {
        return Promise.resolve(DISPOSED);
      }
      isPlaying = true;
      run();
      return Promise.resolve(START_OK);
    },
    playMove: () => Promise.resolve(NOT_HUMAN_TURN),
    restart: async () => {
      const result = await session.restart();
      if (isPlaying) run();
      return result;
    },
    stop: () => {
      isPlaying = false;
      return session.stop();
    },
    undoTo: (ply) => {
      const result = session.undoTo(ply);
      if (isPlaying && result.status === "success") run();
      return result;
    },
    dispose: () => {
      isPlaying = false;
      session.dispose();
    },
  };
};

type EngineOptions = {
  /** Pause before each AI-vs-AI move. */
  moveDelayMs?: number;
};

/**
 * Creates an idle game. Call `start()` before the first move and `dispose()`
 * when the game is permanently removed. In AI vs AI, `start()` plays the
 * whole game, one move per `moveDelayMs`.
 */
export const createGameEngine = (
  config: GameConfig,
  { moveDelayMs = AI_VS_AI_MOVE_DELAY_MS }: EngineOptions = {},
): GameEngine =>
  config.mode === GAME_MODE.aivsai
    ? createAivsAiEngine(config, moveDelayMs)
    : createHumanEngine(config);
