import { useCallback } from "react";

import { useArrowNavInput } from "@/features/Game/hooks/useArrowNavInput";
import { useGameEngine } from "@/features/Game/hooks/useGameEngine";
import { useGameViewModel } from "@/features/Game/hooks/useGameViewModel";
import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";
import { useGoBack } from "@/hooks/useGoBack";
import { ROUTES, useRouteState } from "@/navigation";
import { useSettingsShowHistory } from "@/services/settings";

import { Game as GameView } from "../features/Game";
import { GameFooter } from "../features/Game/components/GameFooter";

export const Game = () => {
  useGoBack();
  const engine = useGameEngine(useRouteState(ROUTES.game));
  const showHistory = useSettingsShowHistory();
  const { gameState, ui, commands, makeInteraction } = useGameViewModel(engine);
  const { isGameOver, canSelectFields, canShowHistory } = getGameControls(
    gameState,
    showHistory,
  );
  useArrowNavInput({
    ui,
    commands,
    isBoardActive: !isGameOver && canSelectFields,
  });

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
        cellCount={gameState.board.length}
        historyLength={gameState.history.length}
        isHistoryModeOn={ui.historyMode}
        showHistory={canShowHistory}
        canSelectFields={canSelectFields}
        onSubmit={handleOptionSelect}
        onRestart={commands.restart}
      />
    </>
  );
};
