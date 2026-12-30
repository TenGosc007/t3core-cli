import type { Room } from "./types";
import type { OnlineLink } from "@/features/Game/engine";

/** Connects the game engine to a room whose first game has started. */
export const createOnlineLink = (room: Room): OnlineLink => ({
  subscribe: room.subscribe,
  getState: () => {
    const { connection, room: state } = room.getSnapshot();
    const game = "game" in state ? state.game : null;
    if (game === null) throw new Error("The room has no game yet");
    return { game, connection, isOpen: state.phase === "playing" };
  },
  playMove: room.playMove,
  offerRematch: room.offerRematch,
});
