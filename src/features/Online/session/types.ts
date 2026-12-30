import type { GameEnding } from "./gameState";
import type { CliVariant, PlayerSymbol } from "@/features/Game/engine/types";
import type { ConnectionState } from "@/services/network/transport";

export type OpponentStatus = "online" | "away" | "left";

/** The game in the room, for display. */
export type RoomGame = {
  /** Number of the game in the room, from 1. */
  readonly gameId: number;
  readonly variant: CliVariant;
  readonly localSymbol: PlayerSymbol;
  readonly moves: readonly number[];
  /** How the game ended without a last move; null while it runs or when the board decided. */
  readonly ending: GameEnding | null;
  readonly isOver: boolean;
  readonly opponent: OpponentStatus;
  /** The opponent has been away long enough to end the game as a win. */
  readonly canClaimAbsence: boolean;
  /** Who wants another game; it starts once both do. */
  readonly rematch: { readonly local: boolean; readonly opponent: boolean };
};

/** Why the host still waits after somebody tried to join. */
export type WaitingNotice =
  | "guest-cannot-show-board"
  | "guest-must-update"
  | "host-must-update";

export type CloseReason =
  /** We left. */
  | "left"
  | "host-left"
  | "room-full"
  /** Our terminal cannot show the host's board. */
  | "cannot-show-board"
  | "guest-must-update"
  | "host-must-update"
  /** The two games contradict each other, which only a faulty opponent causes. */
  | "conflict";

export type RoomState =
  | { readonly phase: "waiting"; readonly notice: WaitingNotice | null }
  /** `noAnswer`: no host has answered for a while; joining goes on. */
  | { readonly phase: "joining"; readonly noAnswer: boolean }
  | { readonly phase: "playing"; readonly game: RoomGame }
  | {
      readonly phase: "closed";
      readonly reason: CloseReason;
      /** The last game, if one started. */
      readonly game: RoomGame | null;
    };

/** Stable until something in it changes. */
export type RoomSnapshot = {
  readonly connection: ConnectionState;
  readonly room: RoomState;
};

export type PlayResult =
  | "played"
  | "no-game"
  | "game-over"
  | "opponent-turn"
  | "not-connected"
  | "illegal";

export type Room = {
  subscribe: (callback: () => void) => () => void;
  getSnapshot: () => RoomSnapshot;
  playMove: (cell: number) => PlayResult;
  /** Gives up the running game. */
  resign: () => void;
  /** Ends the game as a win over an absent opponent; see `canClaimAbsence`. */
  claimAbsence: () => void;
  /** Asks for another game with swapped symbols, or agrees to one. */
  offerRematch: () => void;
  /**
   * Leaves the room, which gives up a running game. Resolves once the
   * opponent has been told or the transport's time limit has passed.
   */
  close: () => Promise<void>;
};
