import { parseRoomCode } from "../protocol/roomCode";

/** Longest input kept: a code with some extra spaces or dashes. */
const MAX_LENGTH = 32;

/**
 * Cleans a typed or pasted code for the prompt. Of a pasted invitation it
 * keeps the part after `--join`, and it drops line breaks and other
 * characters that would break the frame.
 */
export const cleanCodeInput = (input: string): string =>
  (input.split(/--join[=\s]/).at(-1) ?? "")
    .replace(/[^0-9A-Za-z -]/g, "")
    .toUpperCase()
    .slice(0, MAX_LENGTH);

export type CodeSubmission =
  | { readonly code: string; readonly error: null }
  | { readonly code: null; readonly error: string };

export const submitCode = (input: string): CodeSubmission => {
  const code = parseRoomCode(input);
  if (code !== null) return { code, error: null };
  return {
    code: null,
    error:
      input.trim() === ""
        ? "Enter the room code"
        : "Not a room code: it has 16 characters, such as ABCD-EFGH-JKMN-PQRS",
  };
};
