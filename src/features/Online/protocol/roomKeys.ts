import { hkdfSync } from "node:crypto";

import { parseRoomCode } from "./roomCode";

/** The host creates the room; the guest joins it with the code. */
export type RoomRole = "host" | "guest";

/** What both players derive from the room code. */
export type RoomKeys = {
  /**
   * Names the room on the broker. Everyone there can read topic names, so it
   * reveals neither the code nor the keys.
   */
  readonly topicId: string;
  /** The encryption key for the messages each role sends. */
  readonly senderKeys: Readonly<Record<RoomRole, Buffer>>;
};

const SALT = "t3core-cli/online";
const TOPIC_BYTES = 16;
const KEY_BYTES = 32;

// Each value has its own label, so none of them reveals another. The labels
// do not name the protocol version: players with different versions must still
// meet in the room to learn that one of them has to update.
const derive = (code: string, label: string, length: number): Buffer =>
  Buffer.from(hkdfSync("sha256", code, SALT, label, length));

/**
 * Derives the topic and the keys of a room. HKDF is enough here because a
 * room code is random and long; it would not protect a chosen password.
 * @throws {RangeError} When `code` is not a room code.
 */
export const deriveRoomKeys = (code: string): RoomKeys => {
  const parsed = parseRoomCode(code);
  // The message leaves the code out: it is the room's only secret.
  if (parsed === null) throw new RangeError("Not a room code");
  return {
    topicId: derive(parsed, "topic", TOPIC_BYTES).toString("hex"),
    senderKeys: {
      host: derive(parsed, "host key", KEY_BYTES),
      guest: derive(parsed, "guest key", KEY_BYTES),
    },
  };
};
