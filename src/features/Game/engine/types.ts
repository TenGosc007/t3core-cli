import type {
  BoardSnapshot,
  EngineError,
  GameStatus,
  PlayerSymbol,
  SessionPhase,
} from "t3core";

export type {
  BoardField,
  BoardSnapshot,
  EngineError,
  GameMove,
  GameStatus,
  PlayerSymbol,
  PlayMoveResult,
  RestartResult,
  SessionSnapshot,
  StartResult,
  StopResult,
  UndoToResult,
} from "t3core";

/** Fixed t3core symbols; O always opens the game. */
export const PLAYER_SYMBOLS = ["O", "X"] as const satisfies readonly [
  PlayerSymbol,
  PlayerSymbol,
];

/** Game modes offered by the CLI; the adapter maps them to t3core modes. */
export const GAME_MODE = {
  pvp: "pvp",
  ai: "ai",
} as const;

export type GameMode = (typeof GAME_MODE)[keyof typeof GAME_MODE];

export const DEFAULT_GAME_MODE: GameMode = GAME_MODE.pvp;

export type AIDifficulty = "normal" | "hard";

export type GameConfig =
  | { mode: typeof GAME_MODE.pvp }
  | {
      mode: typeof GAME_MODE.ai;
      humanSymbol: PlayerSymbol;
      difficulty: AIDifficulty;
      /** Finite seed for reproducible AI moves; omitted means random. */
      seed?: number;
    };

/** Session lifecycle phase reported by t3core. */
export type GamePhase = SessionPhase;

/** Board position after a given number of moves (ply). */
export type HistoryEntry = {
  readonly ply: number;
  readonly board: BoardSnapshot;
};

/** Render state exposed to the UI; stable until the game changes. */
export type GameSnapshot = {
  readonly mode: GameMode;
  readonly phase: GamePhase;
  readonly board: BoardSnapshot;
  readonly currentPlayer: PlayerSymbol;
  readonly gameStatus: GameStatus;
  /** Symbol controlled by the user in AI mode, otherwise null. */
  readonly humanSymbol: PlayerSymbol | null;
  readonly canPlay: boolean;
  readonly movesCount: number;
  readonly error: EngineError | null;
  /** Positions the game can return to; the last entry is the current one. */
  readonly history: readonly HistoryEntry[];
};
