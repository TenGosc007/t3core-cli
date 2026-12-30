import type { OnlineGame, OnlinePlayResult } from "@/features/Game/engine";
import type { ConnectionState } from "@/services/network/transport";

/** The game in the room, for display. */
export type RoomGame = OnlineGame & { readonly isOver: boolean };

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

export type Room = {
  subscribe: (callback: () => void) => () => void;
  getSnapshot: () => RoomSnapshot;
  playMove: (cell: number) => OnlinePlayResult;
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
