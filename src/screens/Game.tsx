import { useCallback } from "react";

import { createGameConfig, GAME_PHASE } from "@/features/Game/engine";
import { useArrowNavInput } from "@/features/Game/hooks/useArrowNavInput";
import { useGameEngine } from "@/features/Game/hooks/useGameEngine";
import { useGameViewModel } from "@/features/Game/hooks/useGameViewModel";
import { useGoBack } from "@/hooks/useGoBack";
import { useGameModeState } from "@/navigation";
import { useSettingsShowHistory } from "@/services/settings";

import { Game as GameView } from "../features/Game";
import { GameFooter } from "../features/Game/components/GameFooter";

export const Game = () => {
  useGoBack();
  const gameMode = useGameModeState();
  const engine = useGameEngine(createGameConfig(gameMode));
  const showHistory = useSettingsShowHistory();
  const { gameState, ui, commands, makeInteraction } = useGameViewModel(engine);
  const isGameOver =
    gameState.phase === GAME_PHASE.finished ||
    gameState.phase === GAME_PHASE.error;
  useArrowNavInput({ ui, commands, isBoardActive: !isGameOver });

  const handleOptionSelect = useCallback(
    (value: string) => {
      makeInteraction(value);
      if (isNaN(+value)) return;
      if (ui.historyMode) commands.resumeFromHistory(+value);
      else commands.makeMove(+value - 1);
    },
    [makeInteraction, ui.historyMode, commands],
  );

  return (
    <>
      <GameView gameState={gameState} ui={ui} />

      <GameFooter
        phase={gameState.phase}
        historyLength={gameState.history.length}
        isHistoryModeOn={ui.historyMode}
        showHistory={showHistory}
        onSubmit={handleOptionSelect}
        onRestart={commands.restart}
      />
    </>
  );
};
