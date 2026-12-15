import type { GamePhase } from "../../engine/gameEngine";

import { ConfirmQuestion } from "@/components/ConfirmQuestion";
import { Footer } from "@/components/Footer";

import { getGameInputSchema } from "../../validation/gameInputSchema";
import { historyInputSchema } from "../../validation/historyInputSchema";
import { GameEndFooter } from "./GameEndFooter";
import { getGameFooterHints } from "./getGameFooterHints";

// Phases that end play until the game is restarted.
const END_MESSAGES: Partial<Record<GamePhase, string>> = {
  finished: "Enter: play again · q: back",
  error: "Enter: restart · q: back",
};

type GameFooterProps = {
  phase: GamePhase;
  /** Number of board cells; fields are numbered from 1. */
  cellCount: number;
  historyLength: number;
  isHistoryModeOn?: boolean;
  showHistory?: boolean;
  /** False in AI vs AI, where the user only watches. */
  canSelectFields?: boolean;
  /** What `Esc` does, shown in the hints; "esc Back" by default. */
  exitHint?: string;
  /** A yes/no question that replaces the hints and the field input. */
  question?: string | null;
  onSubmit: (value: string) => void;
  onRestart: () => void;
};

export const GameFooter = ({
  phase,
  cellCount,
  historyLength,
  isHistoryModeOn,
  showHistory,
  canSelectFields = true,
  exitHint,
  question,
  onSubmit,
  onRestart,
}: GameFooterProps) => {
  const endMessage = END_MESSAGES[phase];

  if (question) return <ConfirmQuestion question={question} />;

  if (endMessage && !isHistoryModeOn) {
    return <GameEndFooter message={endMessage} onConfirm={onRestart} />;
  }

  const { hints, arrowNavHints } = getGameFooterHints(
    cellCount,
    historyLength,
    isHistoryModeOn,
    showHistory,
    canSelectFields,
    exitHint,
  );

  return (
    <Footer
      onSubmit={onSubmit}
      hints={hints}
      arrowNavHints={arrowNavHints}
      validationSchema={
        isHistoryModeOn
          ? historyInputSchema(historyLength - 1)
          : getGameInputSchema(canSelectFields, cellCount)
      }
    />
  );
};
