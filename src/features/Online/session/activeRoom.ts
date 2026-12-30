import type { Room, RoomSnapshot } from "./types";

import { create } from "zustand";

/** The room this command is in; at most one. */
export type ActiveRoom = {
  readonly code: string;
  readonly room: Room;
  readonly snapshot: RoomSnapshot;
};

type OpenedRoom = Pick<ActiveRoom, "code" | "room">;

/**
 * Lives outside the router, so a room can stay open while screens change.
 * Change it only through `openRoom` and `releaseRoom`.
 */
export const useActiveRoomStore = create<{ active: ActiveRoom | null }>(() => ({
  active: null,
}));

let current: { owner: object; close: () => void } | null = null;
let pendingClose: ReturnType<typeof setTimeout> | null = null;

const cancelPendingClose = () => {
  if (pendingClose !== null) clearTimeout(pendingClose);
  pendingClose = null;
};

const closeCurrent = () => {
  cancelPendingClose();
  current?.close();
  current = null;
};

/**
 * Opens a room for `owner` and closes any other. The same owner keeps its
 * room, so StrictMode's immediate remount in development does not open two.
 * @param onOpponentJoined - Called once, when the host's first game starts.
 */
export const openRoom = (
  owner: object,
  createRoom: () => OpenedRoom,
  onOpponentJoined: () => void,
) => {
  if (current?.owner === owner) {
    cancelPendingClose();
    return;
  }
  closeCurrent();

  const { code, room } = createRoom();
  let wasWaiting = false;
  const publish = () => {
    const snapshot = room.getSnapshot();
    const { phase } = snapshot.room;
    if (wasWaiting && phase === "playing") onOpponentJoined();
    wasWaiting = phase === "waiting";
    useActiveRoomStore.setState({ active: { code, room, snapshot } });
  };
  const unsubscribe = room.subscribe(publish);
  publish();
  current = {
    owner,
    close: () => {
      unsubscribe();
      useActiveRoomStore.setState({ active: null });
      // The open connection keeps the process running until the opponent has
      // been told, so nothing has to wait for the promise.
      void room.close();
    },
  };
};

/** Closes the room on the next tick unless its owner opens it again. */
export const releaseRoom = (owner: object) => {
  if (current?.owner !== owner) return;
  cancelPendingClose();
  pendingClose = setTimeout(closeCurrent, 0);
};
