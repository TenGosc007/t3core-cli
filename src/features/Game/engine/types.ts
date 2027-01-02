import type { OnlineGame, OnlineLinkState } from "./onlineLink";
import type {
  AIDifficulty,
  BoardSnapshot,
  EngineError,
  GameMove,
  GamePlayers,
  GameStatus,
  PlayerSymbol,
  PlayMoveResult as SessionMoveResult,
  SessionPhase,
  UltimateState,
  VanishingState,
  VariantDescriptor,
  VariantId,
} from "t3core";

export { PLAYER_SYMBOLS } from "t3core";

export type {
  AIDifficulty,
  AIPlayerSummary,
  BoardField,
  BoardSnapshot,
  EngineError,
  GameMove,
  GamePlayers,
  GameStatus,
  PlayerSymbol,
  RestartResult,
  SessionSnapshot,
  StartResult,
  StopResult,
  UltimateState,
  UndoToResult,
  VanishingState,
  VariantDescriptor,
  VariantId,
} from "t3core";

/**
 * The outcome of a move. An online game adds two refusals: the connection is
 * down, or the game has as many moves as the players can exchange.
 */
export type PlayMoveResult =
  | SessionMoveResult
  | {
      readonly status: "rejected";
      readonly reason: "not_connected" | "move_limit";
    };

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
 * Boards offered by the CLI, in the t3core order. A test compares the list
 * with the t3core variants, so a new variant fails it until the CLI offers it
 * or the test names it as left out on purpose.
 */
export const CLI_VARIANTS = [
  "classic-3x3",
  "four-in-row-5x5",
  "five-in-row-7x7",
  "gomoku-15x15",
  "ultimate-9x9",
  "vanishing-3x3",
  "vanishing-5x5",
  "vanishing-7x7",
] as const satisfies readonly VariantId[];

export type CliVariant = (typeof CLI_VARIANTS)[number];

/** Preselected board; also the t3core default. */
export const DEFAULT_VARIANT: CliVariant = "classic-3x3";

/**
 * A timed game against the AI for the records. Not a `GameMode`: the
 * adapter plays it as an AI game, and the snapshot marks it as ranked.
 */
export const RANKED_MODE = "ranked";

/** A game against a player on another computer. Not a `GameMode` either. */
export const ONLINE_MODE = "online";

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

/**
 * A finished ranked game, from the user's side. Times are in milliseconds
 * and not rounded.
 */
export type RankedSummary = {
  readonly outcome: "win" | "loss" | "draw";
  readonly variant: RankedVariant;
  readonly level: RankedLevel;
  /**
   * The records table of this board and level version, such as
   * "five-in-row-7x7/master-v1"; a new level version starts a new table.
   */
  readonly category: string;
  /** Cells in a row that win. */
  readonly winLength: number;
  readonly humanMoves: number;
  readonly aiMoves: number;
  readonly playerTimeMs: number;
  readonly aiTimeMs: number;
  readonly gameTimeMs: number;
  readonly occupiedCells: number;
  readonly totalCells: number;
  /**
   * The game ran with the ranked settings (no undo or pause, timing on, the
   * user as O), so its result may be scored and recorded.
   */
  readonly verified: boolean;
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

/** What an online game adds to a game of two people. */
export type OnlineState = Pick<
  OnlineGame,
  "gameId" | "localSymbol" | "opponent" | "canClaimAbsence" | "rematch"
> &
  Pick<OnlineLinkState, "connection" | "isOpen">;

/** Session lifecycle phase reported by t3core. */
export type GamePhase = SessionPhase;

/**
 * A position the game can return to: the number of moves (ply) played to
 * reach it. `getHistoryPosition` rebuilds it when it is previewed.
 */
export type HistoryEntry = {
  readonly ply: number;
};

/** Render state exposed to the UI; stable until the game changes. */
export type GameSnapshot = {
  /** A ranked game plays in the AI mode, an online one in PvP. */
  readonly mode: GameMode;
  /** The ranked level, or null outside Ranked. */
  readonly ranked: RankedGame | null;
  /** The room's part of an online game, or null in other games. */
  readonly online: OnlineState | null;
  readonly phase: GamePhase;
  /**
   * Whether t3core measures the game's time, which only a ranked game does.
   * Only then does `GameEngine.getTurnElapsedMs` return a number.
   */
  readonly timed: boolean;
  /** Board size, winning line length and draw rule; fixed for a game. */
  readonly variant: VariantDescriptor;
  /** Row-major cells; `variant.columns` cells per row. */
  readonly board: BoardSnapshot;
  /**
   * On the vanishing boards, the cell of the symbol each player's next move
   * removes; null for a player below the limit and once the game has ended.
   * Null on the other boards. The same object until the board changes.
   */
  readonly vanishing: VanishingState | null;
  /**
   * On Ultimate 9×9, the small board to play in and the result of each; null
   * on the other boards. The same object until the board changes.
   */
  readonly ultimate: UltimateState | null;
  /** Zero-based cells the rules allow next; empty once the game has ended. */
  readonly legalMoves: readonly number[];
  readonly currentPlayer: PlayerSymbol;
  readonly gameStatus: GameStatus;
  /** Symbol controlled by the user in AI mode, otherwise null. */
  readonly humanSymbol: PlayerSymbol | null;
  /**
   * The AI engine of each symbol, null for a human: t3core's description,
   * with the registration ID in `provider` for an external engine. The same
   * object for the whole game.
   */
  readonly players: GamePlayers;
  /** Whether the user may move now; false online without a connection. */
  readonly canPlay: boolean;
  readonly movesCount: number;
  /** Moves that led to `board`, oldest first; the same array until it changes. */
  readonly moves: readonly GameMove[];
  readonly error: EngineError | null;
  /** Positions the game can return to; the last entry is the current one. */
  readonly history: readonly HistoryEntry[];
  /**
   * The summary of a finished ranked game, otherwise null. The same object
   * for the rest of that game, so it can key work done once per game.
   */
  readonly rankedSummary: RankedSummary | null;
};

/** What the board shows: the game's current position, or an earlier one. */
export type GamePosition = Pick<
  GameSnapshot,
  | "board"
  | "moves"
  | "legalMoves"
  | "currentPlayer"
  | "gameStatus"
  | "ultimate"
  | "vanishing"
>;
