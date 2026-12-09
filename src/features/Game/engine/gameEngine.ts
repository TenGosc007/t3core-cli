import type {
  GameConfig,
  GameMode,
  GameSnapshot,
  PlayMoveResult,
  RestartResult,
  StartResult,
  StopResult,
  UndoToResult,
} from "./types";
import type { HumanOptions, SessionSnapshot } from "t3core";

import { TicTacToe } from "t3core";

import { getHistoryEntries } from "./history";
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
  /**
   * Returns to the position after `ply` moves, taken from `history`.
   * Choosing the current position changes nothing.
   */
  undoTo: (ply: number) => UndoToResult;
  dispose: () => void;
};

export const createGameConfig = (mode: GameMode): GameConfig =>
  mode === GAME_MODE.ai
    ? { mode, humanSymbol: PLAYER_SYMBOLS[0], difficulty: "normal" }
    : { mode };

// t3core exports no runtime mode constants, so its modes stay literals here.
const toSessionOptions = (config: GameConfig): HumanOptions =>
  config.mode === GAME_MODE.pvp
    ? { mode: "pvp" }
    : {
        mode: "singleplayer",
        humanSymbol: config.humanSymbol,
        ai: {
          engine: "alphabeta",
          difficulty: config.difficulty,
          seed: config.seed,
        },
      };

const toGameSnapshot = (
  mode: GameMode,
  session: SessionSnapshot,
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
  history: getHistoryEntries(session),
});

const NO_CHANGE: UndoToResult = { status: "success", value: undefined };

/**
 * Creates an idle game. Call `start()` before the first move and `dispose()`
 * when the game is permanently removed.
 */
export const createGameEngine = (config: GameConfig): GameEngine => {
  const session = new TicTacToe(toSessionOptions(config));

  let source = session.getSnapshot();
  let snapshot = toGameSnapshot(config.mode, source);

  // Derives the UI snapshot once per session snapshot to keep it stable.
  const getSnapshot = (): GameSnapshot => {
    const next = session.getSnapshot();
    if (next === source) return snapshot;

    source = next;
    snapshot = toGameSnapshot(config.mode, next);
    return snapshot;
  };

  return {
    subscribe: session.subscribe,
    getSnapshot,
    start: () => session.start(),
    playMove: (index) => session.playMove(index),
    restart: () => session.restart(),
    stop: () => session.stop(),
    // t3core refuses the current position, but the history lists it last.
    undoTo: (ply) =>
      ply === session.movesCount ? NO_CHANGE : session.undoTo(ply),
    dispose: () => session.dispose(),
  };
};
