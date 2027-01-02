import { hkdfSync, scryptSync } from "node:crypto";

import { isLongRoomCode, parseRoomCode } from "./roomCode";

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

// About 0.1 s and 64 MB for every code. Node.js refuses more than 32 MB
// without `maxmem`. Changing a value separates players of different releases.
const SCRYPT_OPTIONS = { N: 2 ** 16, r: 8, p: 1, maxmem: 2 ** 27 };

/**
 * The secret behind the keys. A short code goes through scrypt, so trying
 * every code takes too much time and memory. A long one is used as it is, as
 * in version 5.0.0.
 */
const getSecret = (code: string): string | Buffer =>
  isLongRoomCode(code)
    ? code
    : scryptSync(code, SALT, KEY_BYTES, SCRYPT_OPTIONS);

// Each value has its own label, so none of them reveals another. The labels
// do not name the protocol version: players with different versions must still
// meet in the room to learn that one of them has to update.
const derive = (secret: string | Buffer, label: string, length: number): Buffer =>
  Buffer.from(hkdfSync("sha256", secret, SALT, label, length));

/**
 * Derives the topic and the keys of a room. It blocks for about 0.1 s, so
 * call it once per room and never while rendering.
 * @throws {RangeError} When `code` is not a room code.
 */
export const deriveRoomKeys = (code: string): RoomKeys => {
  const parsed = parseRoomCode(code);
  // The message leaves the code out: it is the room's only secret.
  if (parsed === null) throw new RangeError("Not a room code");
  const secret = getSecret(parsed);
  return {
    topicId: derive(secret, "topic", TOPIC_BYTES).toString("hex"),
    senderKeys: {
      host: derive(secret, "host key", KEY_BYTES),
      guest: derive(secret, "guest key", KEY_BYTES),
    },
  };
};
