import type {
  BoardSnapshot,
  EngineError,
  GameStatus,
  PlayerSymbol,
  SessionSnapshot,
} from "t3core";

export type {
  BoardField,
  BoardSnapshot,
  EngineError,
  GameStatus,
  PlayerSymbol,
  PlayMoveResult,
  RestartResult,
  StartResult,
  UndoResult,
} from "t3core";

/** Fixed t3core symbols; O always opens the game. */
export const PLAYER_SYMBOLS = ["O", "X"] as const satisfies readonly [
  PlayerSymbol,
  PlayerSymbol,
];

/** Game modes offered by the CLI. */
export const GAME_MODES = ["pvp", "ai"] as const;

export type GameMode = (typeof GAME_MODES)[number];

export const DEFAULT_GAME_MODE: GameMode = "pvp";

export type AIDifficulty = "normal" | "hard";

export type GameConfig =
  | { mode: "pvp" }
  | {
      mode: "ai";
      humanSymbol: PlayerSymbol;
      difficulty: AIDifficulty;
      /** Finite seed for reproducible AI moves; omitted means random. */
      seed?: number;
    };

export type GamePhase = SessionSnapshot["phase"];

/** Board position recorded after a given number of moves (ply). */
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
