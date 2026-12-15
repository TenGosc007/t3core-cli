import type {
  AIDifficulty,
  BoardSnapshot,
  EngineError,
  GameMove,
  GameStatus,
  PlayerSymbol,
  SessionPhase,
  VariantDescriptor,
  VariantId,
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
  VariantDescriptor,
  VariantId,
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

/**
 * Boards offered by the CLI, in the t3core order; a test keeps the list in
 * sync with `TicTacToe.getVariants()`.
 */
export const CLI_VARIANTS = [
  "classic-3x3",
  "four-in-row-5x5",
  "five-in-row-7x7",
  "gomoku-15x15",
] as const satisfies readonly VariantId[];

export type CliVariant = (typeof CLI_VARIANTS)[number];

/** Preselected board; also the t3core default. */
export const DEFAULT_VARIANT: CliVariant = "classic-3x3";

/**
 * A timed game against the AI for the records. Not a `GameMode`: the
 * adapter plays it as an AI game, and the snapshot marks it as ranked.
 */
export const RANKED_MODE = "ranked";

/** Boards offered in Ranked, smallest first; 3×3 always ends in a draw. */
export const RANKED_VARIANTS = [
  "four-in-row-5x5",
  "five-in-row-7x7",
  "gomoku-15x15",
] as const satisfies readonly CliVariant[];

export type RankedVariant = (typeof RANKED_VARIANTS)[number];

/** Preselected ranked board. */
export const DEFAULT_RANKED_VARIANT: RankedVariant = "five-in-row-7x7";

/** AI levels of Ranked, easiest first. */
export const RANKED_LEVELS = ["challenger", "master"] as const;

export type RankedLevel = (typeof RANKED_LEVELS)[number];

/** What makes a game ranked; null in other games. */
export type RankedGame = {
  readonly level: RankedLevel;
};

export type GameConfig =
  | { mode: typeof GAME_MODE.pvp; variant: VariantId }
  | {
      mode: typeof GAME_MODE.ai;
      variant: VariantId;
      humanSymbol: PlayerSymbol;
      difficulty: AIDifficulty;
      /** Finite seed for reproducible AI moves; omitted means random. */
      seed?: number;
    }
  | {
      mode: typeof GAME_MODE.aivsai;
      variant: VariantId;
      /** Level of both AI players. */
      difficulty: AIDifficulty;
      /** Finite seed for O; X uses the next integer. Omitted means random. */
      seed?: number;
    }
  | {
      /** The user plays O and starts; timed, without undo or pause, no seed. */
      mode: typeof RANKED_MODE;
      variant: RankedVariant;
      level: RankedLevel;
    };

/** Session lifecycle phase reported by t3core. */
export type GamePhase = SessionPhase;

/**
 * A position the game can return to: the number of moves (ply) played to
 * reach it. `getHistoryBoard` builds its board when it is previewed.
 */
export type HistoryEntry = {
  readonly ply: number;
};

/** Render state exposed to the UI; stable until the game changes. */
export type GameSnapshot = {
  /** A ranked game plays in the AI mode; see `ranked`. */
  readonly mode: GameMode;
  /** The ranked level, or null outside Ranked. */
  readonly ranked: RankedGame | null;
  readonly phase: GamePhase;
  /** Board size, winning line length and draw rule; fixed for a game. */
  readonly variant: VariantDescriptor;
  /** Row-major cells; `variant.columns` cells per row. */
  readonly board: BoardSnapshot;
  readonly currentPlayer: PlayerSymbol;
  readonly gameStatus: GameStatus;
  /** Symbol controlled by the user in AI mode, otherwise null. */
  readonly humanSymbol: PlayerSymbol | null;
  readonly canPlay: boolean;
  readonly movesCount: number;
  /** Moves that led to `board`, oldest first; the same array until it changes. */
  readonly moves: readonly GameMove[];
  readonly error: EngineError | null;
  /** Positions the game can return to; the last entry is the current one. */
  readonly history: readonly HistoryEntry[];
};
