import { useCallback } from "react";

import { useAfterGameViewInput } from "@/features/Game/hooks/useAfterGameViewInput";
import { useArrowNavInput } from "@/features/Game/hooks/useArrowNavInput";
import { useForfeitConfirm } from "@/features/Game/hooks/useForfeitConfirm";
import { useGameEngine } from "@/features/Game/hooks/useGameEngine";
import { useGameViewModel } from "@/features/Game/hooks/useGameViewModel";
import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";
import { RANKED_LEVEL_DETAILS } from "@/features/RankedLevel";
import {
  RankedAfterGame,
  usePlayAgainGate,
  useRankedResult,
} from "@/features/Records";
import { useGoBack } from "@/hooks/useGoBack";
import { ROUTES, useNavigateBack, useRouteState } from "@/navigation";
import { useSettingsShowHistory } from "@/services/settings";

import { Game as GameView } from "../features/Game";
import { GameFooter } from "../features/Game/components/GameFooter";

export const Game = () => {
  const engine = useGameEngine(useRouteState(ROUTES.game));
  const showHistory = useSettingsShowHistory();
  const { gameState, ui, commands, makeInteraction } = useGameViewModel(engine);
  const { isGameOver, canSelectFields, canShowHistory, canForfeit } =
    getGameControls(gameState, showHistory);

  // A running ranked game cannot pause, so `q` and `Esc` ask before giving
  // it up; otherwise they go back. Leaving cannot stop a ranked game, so
  // giving up disposes it at once: an AI answer that arrives before the
  // deferred disposal would otherwise still play a move and ring the bell.
  const goBack = useNavigateBack();
  const giveUp = useCallback(() => {
    engine.dispose();
    goBack();
  }, [engine, goBack]);
  const isForfeitOpen = useForfeitConfirm({
    isActive: canForfeit,
    confirming: ui.forfeitConfirming,
    setConfirming: commands.setForfeitConfirm,
    onForfeit: giveUp,
  });

  // After a ranked game the summary replaces the board after a delay, a
  // top-10 result asks for a name, and Enter plays again only after a lock.
  // While the name prompt is open, it alone reads the keyboard.
  const { rankedSummary: summary, variant } = gameState;
  const showRecords = useCallback(
    () => commands.setAfterGameView("records"),
    [commands],
  );
  const result = useRankedResult(summary, showRecords);
  const playAgain = usePlayAgainGate(result.playAgainKey, commands.restart);
  useAfterGameViewInput({
    isActive: result.isSummaryShown && !result.isPromptOpen,
    view: ui.afterGameView,
    setView: commands.setAfterGameView,
  });

  useGoBack({ isActive: !canForfeit && !result.isHoldingLeave });
  useArrowNavInput({
    ui,
    commands,
    isBoardActive: !isGameOver && canSelectFields,
    isActive: !isForfeitOpen && !result.isPromptOpen,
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

  const afterGameView = result.isSummaryShown ? ui.afterGameView : null;

  return (
    <>
      <GameView
        gameState={gameState}
        ui={ui}
        rankedLabel={
          gameState.ranked && RANKED_LEVEL_DETAILS[gameState.ranked.level].label
        }
        afterGameView={afterGameView}
        afterGameContent={
          summary &&
          (afterGameView === "summary" || afterGameView === "records") && (
            <RankedAfterGame
              view={afterGameView}
              summary={summary}
              result={result}
              boardLabel={`${variant.rows}×${variant.columns}`}
              levelLabel={RANKED_LEVEL_DETAILS[summary.level].label}
            />
          )
        }
      />

      <GameFooter
        phase={gameState.phase}
        cellCount={gameState.board.length}
        historyLength={gameState.history.length}
        isHistoryModeOn={ui.historyMode}
        showHistory={canShowHistory}
        canSelectFields={canSelectFields}
        exitHint={canForfeit ? "esc Give up" : undefined}
        question={isForfeitOpen ? "Give up this game?" : null}
        endMessage={
          result.isPromptOpen
            ? "Enter: save the record · Esc: skip"
            : result.isHoldingLeave
              ? "Top 10! Name your record in the summary"
              : undefined
        }
        isEndActive={!result.isPromptOpen}
        isEndReady={summary ? playAgain.isUnlocked : undefined}
        onSubmit={handleOptionSelect}
        onRestart={summary ? playAgain.confirm : commands.restart}
      />
    </>
  );
};
