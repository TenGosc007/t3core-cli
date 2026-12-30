import type { Judge, Verdict } from "@/features/Online/session/gameState";

import { judgeMoves as judge } from "@/features/Game/engine";

const cache = new Map<string, Verdict>();

/** The real rules of t3core, remembered so that long random games stay fast. */
export const judgeMoves: Judge = (variant, moves) => {
  const key = `${variant}:${moves.join()}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const verdict = judge(variant, moves);
  cache.set(key, verdict);
  return verdict;
};
