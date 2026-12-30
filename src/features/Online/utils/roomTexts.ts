import type { CloseReason, WaitingNotice } from "../session/types";

const UPDATE_COMMAND = "npx t3core-cli@latest";

/** Shown to the host while it goes on waiting. */
export const WAITING_NOTICES: Record<WaitingNotice, string> = {
  "guest-cannot-show-board":
    "A player could not join: their terminal is too narrow for this board.",
  "guest-must-update": `A player could not join: they need a newer version (${UPDATE_COMMAND}).`,
  "host-must-update": `A player could not join: you need a newer version (${UPDATE_COMMAND}).`,
};

/** Why the room is closed. */
export const CLOSE_TEXTS: Record<CloseReason, string> = {
  left: "You left the room.",
  "host-left": "The host left the room.",
  "room-full": "The room is full.",
  "cannot-show-board":
    "Your terminal is too narrow for the host's board. Widen the window and join again.",
  "guest-must-update": `You need a newer version to join this room (${UPDATE_COMMAND}).`,
  "host-must-update": `The host needs a newer version (${UPDATE_COMMAND}).`,
  conflict: "The game was stopped: the two players' games do not match.",
};
