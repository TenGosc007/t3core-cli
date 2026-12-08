import { Footer } from "@/components/Footer";

import { GAME_PHASE, type GamePhase } from "../../engine/gameEngine";
import { gameInputSchema } from "../../validation/gameInputSchema";
import { historyInputSchema } from "../../validation/historyInputSchema";
import { GameEndFooter } from "./GameEndFooter";
import { getGameFooterHints } from "./getGameFooterHints";

// Phases that end play until the game is restarted.
const END_MESSAGES: Partial<Record<GamePhase, string>> = {
  [GAME_PHASE.finished]: "Enter: play again · q: back to game mode",
  [GAME_PHASE.error]: "Enter: restart · q: back to game mode",
};

type GameFooterProps = {
  phase: GamePhase;
  historyLength: number;
  isHistoryModeOn?: boolean;
  showHistory?: boolean;
  onSubmit: (value: string) => void;
  onRestart: () => void;
};

export const GameFooter = ({
  phase,
  historyLength,
  isHistoryModeOn,
  showHistory,
  onSubmit,
  onRestart,
}: GameFooterProps) => {
  const endMessage = END_MESSAGES[phase];

  if (endMessage && !isHistoryModeOn) {
    return <GameEndFooter message={endMessage} onConfirm={onRestart} />;
  }

  const { hints, arrowNavHints } = getGameFooterHints(
    historyLength,
    isHistoryModeOn,
    showHistory,
  );

  return (
    <Footer
      onSubmit={onSubmit}
      hints={hints}
      arrowNavHints={arrowNavHints}
      validationSchema={
        isHistoryModeOn
          ? historyInputSchema(historyLength - 1)
          : gameInputSchema
      }
    />
  );
};
