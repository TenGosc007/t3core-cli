import type { GameSnapshot } from "@/features/Game/engine";

import { useEffect, useRef } from "react";

import { beep } from "@/services/settings";

/** Rings once per opponent's move, because the player may wait in another window. */
export const useOpponentMoveBell = ({
  moves,
  online,
}: Pick<GameSnapshot, "moves" | "online">) => {
  const localSymbol = online?.localSymbol;
  const lastMove = moves.at(-1);
  const heard = useRef(moves);

  useEffect(() => {
    if (heard.current === moves) return;
    heard.current = moves;
    if (lastMove && lastMove.player !== localSymbol) beep();
  }, [moves, lastMove, localSymbol]);
};
