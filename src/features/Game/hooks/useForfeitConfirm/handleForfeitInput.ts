import type { Key } from "ink";

export type ForfeitInputResult =
  | { type: "noop" }
  | { type: "ask" }
  | { type: "forfeit" }
  | { type: "cancel" };

/**
 * `q` or `Esc` asks whether to give up the running ranked game; `y` or `Y`
 * gives it up and `n` or `N` returns to it.
 */
export const handleForfeitInput = (
  input: string,
  key: Key,
  confirming: boolean,
): ForfeitInputResult => {
  if (!confirming) {
    return key.escape || input === "q" ? { type: "ask" } : { type: "noop" };
  }
  const answer = input.toLowerCase();
  if (answer === "y") return { type: "forfeit" };
  if (answer === "n") return { type: "cancel" };
  return { type: "noop" };
};
