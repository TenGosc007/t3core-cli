import { randomBytes } from "node:crypto";

// Crockford's Base32: no I, L, O or U, which are easy to misread. 32
// characters divide a byte evenly, so every character is equally likely.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 8;
/** The length in version 5.0.0, whose rooms can still be joined. */
const LONG_CODE_LENGTH = 16;
const GROUP_LENGTH = 4;

/** True for the codes of version 5.0.0, too long to be found by guessing. */
export const isLongRoomCode = (code: string): boolean =>
  code.length === LONG_CODE_LENGTH;

/** Letters that people type for the digits they look like. */
const LOOKALIKES: Readonly<Record<string, string>> = { I: "1", L: "1", O: "0" };

const CODE_PATTERN = new RegExp(
  `^(?:[${ALPHABET}]{${CODE_LENGTH}}|[${ALPHABET}]{${LONG_CODE_LENGTH}})$`,
);

/**
 * A new random room code: 8 characters without separators, 40 random bits.
 * The keys of the room come only from the code, and no server limits
 * guessing, so `deriveRoomKeys` makes every guess at a short code slow.
 */
export const generateRoomCode = (): string =>
  Array.from(randomBytes(CODE_LENGTH), (byte) =>
    ALPHABET.charAt(byte % ALPHABET.length),
  ).join("");

/** The code as players see it: `ABCD-EFGH`. */
export const formatRoomCode = (code: string): string =>
  (code.match(new RegExp(`.{1,${GROUP_LENGTH}}`, "g")) ?? []).join("-");

/**
 * Reads a typed or pasted code, ignoring case, spaces and dashes, and reading
 * I and L as 1 and O as 0. Returns it as `generateRoomCode` does, or null when
 * it is not a room code.
 */
export const parseRoomCode = (input: string): string | null => {
  const code = input
    .replace(/[\s-]/g, "")
    .toUpperCase()
    .replace(/[ILO]/g, (letter) => LOOKALIKES[letter] ?? letter);
  return CODE_PATTERN.test(code) ? code : null;
};
