import type { Key } from "ink";

export type ForfeitInputResult =
  | { type: "noop" }
  | { type: "ask" }
  | { type: "forfeit" }
  | { type: "cancel" };

/**
 * `q` or `Esc` asks whether to give up the running ranked game; `y` gives
 * it up and `n` returns to it, as in the exit question.
 */
export const handleForfeitInput = (
  input: string,
  key: Key,
  confirming: boolean,
): ForfeitInputResult => {
  if (!confirming) {
    return key.escape || input === "q" ? { type: "ask" } : { type: "noop" };
  }
  if (input === "y") return { type: "forfeit" };
  if (input === "n") return { type: "cancel" };
  return { type: "noop" };
};
