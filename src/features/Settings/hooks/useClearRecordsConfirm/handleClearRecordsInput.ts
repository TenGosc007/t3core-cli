import type { Key } from "ink";

export type ClearRecordsAnswer = "clear" | "cancel" | "noop";

/** The answer to "Clear all records?": `y` clears, `n` or `Esc` cancels. */
export const handleClearRecordsInput = (
  input: string,
  key: Pick<Key, "escape">,
): ClearRecordsAnswer => {
  const answer = input.toLowerCase();
  if (answer === "y") return "clear";
  if (answer === "n" || key.escape) return "cancel";
  return "noop";
};
