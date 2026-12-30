import type { Room } from "../session/types";
import type { GameSnapshot } from "@/features/Game/engine";

import { useState } from "react";

import { useForfeitConfirm } from "@/features/Game/hooks/useForfeitConfirm";
import { beep } from "@/services/settings";

type Props = {
  room: Pick<Room, "resign" | "claimAbsence">;
  game: Pick<GameSnapshot, "online">;
  /** The game is running, so `q` and `Esc` ask instead of leaving. */
  canEnd: boolean;
};

/**
 * The question that ends a running online game early, or null while it is
 * closed. `q` and `Esc` ask whether to give up. Once the opponent has been
 * away for long, the question opens by itself and offers the win instead.
 */
export const useEndGameQuestion = ({
  room,
  game,
  canEnd,
}: Props): string | null => {
  const canClaim = canEnd && (game.online?.canClaimAbsence ?? false);
  const [question, setQuestion] = useState({ isOpen: false, canClaim, canEnd });

  // A returned opponent or a new game closes the question, so an answer meant
  // for one situation never counts in another.
  if (question.canClaim !== canClaim || question.canEnd !== canEnd) {
    setQuestion({ isOpen: canClaim, canClaim, canEnd });
  }

  const isOpen = useForfeitConfirm({
    isActive: canEnd,
    confirming: question.isOpen,
    setConfirming: (next) => {
      beep();
      setQuestion({ isOpen: next, canClaim, canEnd });
    },
    onForfeit: () => {
      beep();
      setQuestion({ isOpen: false, canClaim, canEnd });
      // The room checks the absence again; it may have ended just now.
      if (canClaim) room.claimAbsence();
      else room.resign();
    },
  });

  if (!isOpen) return null;
  return canClaim
    ? "The opponent has been away for a minute. End the game as your win?"
    : "Give up this game?";
};
