import type { RoomKeys, RoomRole } from "./roomKeys";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Envelope: version (1 byte), nonce (12), authentication tag (16), ciphertext.
// This layout and the cipher must stay the same in every protocol version, so
// that players with different versions can still read each other's version.
const CIPHER = "aes-256-gcm";
const VERSION_BYTES = 1;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const TAG_START = VERSION_BYTES + NONCE_BYTES;
const HEADER_BYTES = TAG_START + TAG_BYTES;

/**
 * Largest envelope accepted, checked before decrypting. The longest message
 * is a `state` with `MAX_MOVES` moves, about 16 kB.
 */
export const MAX_ENVELOPE_BYTES = 32 * 1024;

type Opened = { readonly version: number; readonly payload: Buffer };

// Not encrypted, but any change to it makes the message fail to open.
const getAuthenticatedData = (
  { topicId }: RoomKeys,
  sender: RoomRole,
  version: number,
): Buffer => Buffer.from(`${topicId}/${sender}/${version}`);

/** Encrypts a payload from `sender`, for that room and protocol version only. */
export const sealEnvelope = (
  keys: RoomKeys,
  sender: RoomRole,
  { version, payload }: Opened,
): Buffer => {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv(CIPHER, keys.senderKeys[sender], nonce, {
    authTagLength: TAG_BYTES,
  });
  cipher.setAAD(getAuthenticatedData(keys, sender, version));
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  return Buffer.concat([
    Buffer.from([version]),
    nonce,
    cipher.getAuthTag(),
    encrypted,
  ]);
};

/**
 * Decrypts an envelope from `sender`. Returns null when it is too large, cut
 * short, changed, from another room or from the other role.
 */
export const openEnvelope = (
  keys: RoomKeys,
  sender: RoomRole,
  data: Uint8Array,
): Opened | null => {
  if (data.length < HEADER_BYTES || data.length > MAX_ENVELOPE_BYTES) return null;
  const envelope = Buffer.from(data);
  const version = envelope.readUInt8(0);
  const decipher = createDecipheriv(
    CIPHER,
    keys.senderKeys[sender],
    envelope.subarray(VERSION_BYTES, TAG_START),
    { authTagLength: TAG_BYTES },
  );
  decipher.setAAD(getAuthenticatedData(keys, sender, version));
  decipher.setAuthTag(envelope.subarray(TAG_START, HEADER_BYTES));
  try {
    const payload = Buffer.concat([
      decipher.update(envelope.subarray(HEADER_BYTES)),
      decipher.final(),
    ]);
    return { version, payload };
  } catch {
    // final() throws when the authentication tag does not match.
    return null;
  }
};
