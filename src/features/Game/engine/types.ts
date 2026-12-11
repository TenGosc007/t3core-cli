import type {
  AIDifficulty,
  BoardSnapshot,
  EngineError,
  GameStatus,
  PlayerSymbol,
  SessionPhase,
} from "t3core";

export { PLAYER_SYMBOLS } from "t3core";

export type {
  AIDifficulty,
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

/** Game modes offered by the CLI; the adapter maps them to t3core modes. */
export const GAME_MODE = {
  pvp: "pvp",
  ai: "ai",
  aivsai: "aivsai",
} as const;

export type GameMode = (typeof GAME_MODE)[keyof typeof GAME_MODE];

/**
 * Alpha-beta presets offered by the CLI, easiest first: a subset of the
 * t3core levels, which a test keeps in sync with `getCapabilities()`.
 */
export const CLI_DIFFICULTIES = [
  "easy",
  "normal",
  "hard",
] as const satisfies readonly AIDifficulty[];

export type CliDifficulty = (typeof CLI_DIFFICULTIES)[number];

/** Preselected level; also the t3core default. */
export const DEFAULT_DIFFICULTY: CliDifficulty = "normal";

export type GameConfig =
  | { mode: typeof GAME_MODE.pvp }
  | {
      mode: typeof GAME_MODE.ai;
      humanSymbol: PlayerSymbol;
      difficulty: AIDifficulty;
      /** Finite seed for reproducible AI moves; omitted means random. */
      seed?: number;
    }
  | {
      mode: typeof GAME_MODE.aivsai;
      /** Level of both AI players. */
      difficulty: AIDifficulty;
      /** Finite seed for O; X uses the next integer. Omitted means random. */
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
