import type { Judge, Verdict } from "@/features/Online/session/gameState";

import { replayBoard } from "t3core";

import { getVariantDescriptor } from "@/features/Game/engine";
import { getMover } from "@/features/Online/session/gameState";

const isLegal: (...args: Parameters<Judge>) => boolean = (variant, cells) => {
  const moves = cells.map((position, index) => ({
    player: getMover(index),
    position,
  }));
  try {
    replayBoard(variant, moves);
    return true;
  } catch {
    return false;
  }
};

const cache = new Map<string, Verdict>();

/**
 * The real rules of t3core. `replayBoard` refuses a move after the end of a
 * game, so a game without any legal next move is finished.
 */
export const judgeMoves: Judge = (variant, moves) => {
  const key = `${variant}:${moves.join()}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const { rows, columns } = getVariantDescriptor(variant);
  const verdict = !isLegal(variant, moves)
    ? "illegal"
    : Array.from({ length: rows * columns }).some((_, cell) =>
          isLegal(variant, [...moves, cell]),
        )
      ? "running"
      : "finished";
  cache.set(key, verdict);
  return verdict;
};
