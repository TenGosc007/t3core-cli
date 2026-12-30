import type { CliVariant, PlayerSymbol } from "./types";

// What an online game needs from the room it is played in. The room implements
// it, so the engine does not depend on the online feature.

/** How a game ended without a last move, and the player who lost by it. */
export type OnlineEnding = {
  readonly reason: "resigned" | "absent";
  readonly player: PlayerSymbol;
};

export type OpponentStatus = "online" | "away" | "left";

/** The game both players agree on. */
export type OnlineGame = {
  /** Number of the game in the room, from 1. */
  readonly gameId: number;
  readonly variant: CliVariant;
  readonly localSymbol: PlayerSymbol;
  /** Zero-based cells, oldest first; the same array until it changes. */
  readonly moves: readonly number[];
  /** Null while the game runs or when the board decided. */
  readonly ending: OnlineEnding | null;
  readonly opponent: OpponentStatus;
  /** The opponent has been away long enough to end the game as a win. */
  readonly canClaimAbsence: boolean;
  /** Who wants another game; it starts once both do. */
  readonly rematch: { readonly local: boolean; readonly opponent: boolean };
};

export type OnlineLinkState = {
  readonly game: OnlineGame;
  readonly connection: "connecting" | "online" | "offline";
  /** False once the room has closed, which can leave a game unfinished. */
  readonly isOpen: boolean;
};

export type OnlinePlayResult =
  | "played"
  | "no-game"
  | "game-over"
  | "opponent-turn"
  | "not-connected"
  | "illegal";

export type OnlineLink = {
  /** Reports every change of the state, after it happened. */
  subscribe: (callback: () => void) => () => void;
  getState: () => OnlineLinkState;
  playMove: (cell: number) => OnlinePlayResult;
  offerRematch: () => void;
};
