import type {
  GameConfig,
  GameMode,
  GameSnapshot,
  HistoryEntry,
  PlayMoveResult,
  RestartResult,
  StartResult,
  StopResult,
  UndoResult,
} from "./types";
import type {
  PvPInstance,
  SessionSnapshot,
  SinglePlayerInstance,
} from "t3core";

import { TicTacToe } from "t3core";

import { getHistoryEntries, recordPosition } from "./history";
import { GAME_MODE, PLAYER_SYMBOLS } from "./types";

export * from "./types";

/** Adapter over a t3core session; the only game API the UI uses. */
export type GameEngine = {
  subscribe: (callback: () => void) => () => void;
  getSnapshot: () => GameSnapshot;
  start: () => Promise<StartResult>;
  playMove: (index: number) => Promise<PlayMoveResult>;
  restart: () => Promise<RestartResult>;
  /** Pauses the game and cancels pending AI work; `start()` resumes it. */
  stop: () => StopResult;
  /** Undoes moves until the game is back at the position after `ply` moves. */
  undoTo: (ply: number) => UndoResult;
  dispose: () => void;
};

type HumanSession = PvPInstance | SinglePlayerInstance;

export const createGameConfig = (mode: GameMode): GameConfig =>
  mode === GAME_MODE.ai
    ? { mode, humanSymbol: PLAYER_SYMBOLS[0], difficulty: "normal" }
    : { mode };

// t3core exports no runtime mode constants, so its modes stay literals here.
const createSession = (config: GameConfig): HumanSession => {
  if (config.mode === GAME_MODE.pvp) return new TicTacToe({ mode: "pvp" });

  return new TicTacToe({
    mode: "singleplayer",
    humanSymbol: config.humanSymbol,
    ai: {
      engine: "alphabeta",
      difficulty: config.difficulty,
      seed: config.seed,
    },
  });
};

const toGameSnapshot = (
  mode: GameMode,
  session: SessionSnapshot,
  timeline: readonly HistoryEntry[],
): GameSnapshot => ({
  mode,
  phase: session.phase,
  board: session.board,
  currentPlayer: session.currentPlayer,
  gameStatus: session.gameStatus,
  humanSymbol: session.humanSymbol,
  canPlay: session.canPlay,
  movesCount: session.movesCount,
  error: session.error,
  history: getHistoryEntries(timeline, session.movesCount, session.humanSymbol),
});

/**
 * Creates an idle game. Call `start()` before the first move and `dispose()`
 * when the game is permanently removed.
 */
export const createGameEngine = (config: GameConfig): GameEngine => {
  const session = createSession(config);

  let source = session.getSnapshot();
  let timeline = recordPosition([], source.movesCount, source.board);
  let snapshot = toGameSnapshot(config.mode, source, timeline);

  // Derives the UI snapshot once per session snapshot to keep it stable.
  const sync = (): GameSnapshot => {
    const next = session.getSnapshot();
    if (next === source) return snapshot;

    source = next;
    timeline = recordPosition(timeline, next.movesCount, next.board);
    snapshot = toGameSnapshot(config.mode, next, timeline);
    return snapshot;
  };

  // Registered first, so every position is recorded before the UI renders,
  // even when React skips intermediate snapshots. dispose() removes it.
  session.subscribe(sync);

  const undoTo = (ply: number): UndoResult => {
    let result: UndoResult = { status: "success", value: undefined };
    while (result.status === "success" && session.movesCount > ply) {
      result = session.undo();
    }
    return result;
  };

  return {
    subscribe: session.subscribe,
    getSnapshot: sync,
    start: () => session.start(),
    playMove: (index) => session.playMove(index),
    restart: () => session.restart(),
    stop: () => session.stop(),
    undoTo,
    dispose: () => session.dispose(),
  };
};
