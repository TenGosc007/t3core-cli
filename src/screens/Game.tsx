import type { InteractionKey } from "@/features/Game/constants/gameConstants";
import type { GameEngine, RankedSummary } from "@/features/Game/engine/gameEngine";
import type { UIState } from "@/features/Game/reducers/gameReducer";

import { useCallback, useState } from "react";

import { TerminalTooNarrow } from "@/features/Game/components/TerminalTooNarrow";
import {
  createGameEngine,
  getVariantDescriptor,
} from "@/features/Game/engine/gameEngine";
import { useAfterGameViewInput } from "@/features/Game/hooks/useAfterGameViewInput";
import { useArrowNavInput } from "@/features/Game/hooks/useArrowNavInput";
import { useForfeitConfirm } from "@/features/Game/hooks/useForfeitConfirm";
import { useGameEndKeys } from "@/features/Game/hooks/useGameEndKeys";
import { useGameEngine } from "@/features/Game/hooks/useGameEngine";
import { useGameViewModel } from "@/features/Game/hooks/useGameViewModel";
import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";
import { useShowFieldNumbers } from "@/features/Game/hooks/useShowFieldNumbers";
import {
  useInitialTerminalFit,
  useStopWhenTooNarrow,
} from "@/features/Game/hooks/useTerminalFit";
import {
  getHiddenBoardNotice,
  getTooNarrowLines,
} from "@/features/Game/utils/terminalWidth";
import { RANKED_LEVEL_DETAILS } from "@/features/RankedLevel";
import {
  RankedAfterGame,
  usePlayAgainGate,
  useRankedResult,
} from "@/features/Records";
import { useGoBack } from "@/hooks/useGoBack";
import { ROUTES, useNavigateBack, useRouteState } from "@/navigation";
import {
  useSettingsArrowNav,
  useSettingsShowHistory,
} from "@/services/settings";

import { Game as GameView } from "../features/Game";
import { GameFooter } from "../features/Game/components/GameFooter";
import {
  getActiveInputs,
  getAfterGameView,
  getEndFooterProps,
} from "./gameScreenState";
import { getGameSetupLabel } from "./setupTrail";

type GameCommands = ReturnType<typeof useGameViewModel>["commands"];

/**
 * After a ranked game the summary replaces the board after a delay, a
 * top-10 result asks for a name and opens the records once saved, and Enter
 * plays again only after a lock.
 */
const useRankedEnd = (
  summary: RankedSummary | null,
  commands: GameCommands,
  restart: () => void,
) => {
  const showRecords = useCallback(
    () => commands.setAfterGameView("records"),
    [commands],
  );
  const result = useRankedResult(summary, showRecords);
  const playAgain = usePlayAgainGate(result.playAgainKey, restart);
  return { result, playAgain };
};

type KeysProps = {
  engine: GameEngine;
  ui: UIState;
  commands: GameCommands;
  /** From getActiveInputs: which handlers may read keys. */
  inputs: ReturnType<typeof getActiveInputs>;
  isBoardActive: boolean;
  onEndKey: (key: InteractionKey) => void;
};

/** The game screen's key handlers, each active as `inputs` says. */
const useGameScreenKeys = ({
  engine,
  ui,
  commands,
  inputs,
  isBoardActive,
  onEndKey,
}: KeysProps) => {
  // A running ranked game cannot pause, so `q` and `Esc` ask before giving
  // it up; otherwise they go back. Leaving cannot stop a ranked game, so
  // giving up disposes it at once: an AI answer that arrives before the
  // deferred disposal would otherwise still play a move and ring the bell.
  const goBack = useNavigateBack();
  const giveUp = useCallback(() => {
    engine.dispose();
    goBack();
  }, [engine, goBack]);
  useForfeitConfirm({
    isActive: inputs.forfeit,
    confirming: ui.forfeitConfirming,
    setConfirming: commands.setForfeitConfirm,
    onForfeit: giveUp,
  });
  useGoBack({ isActive: inputs.goBack });
  useArrowNavInput({
    ui,
    commands,
    isBoardActive,
    isActive: inputs.arrowNav,
  });
  useAfterGameViewInput({
    isActive: inputs.afterGameViews,
    view: ui.afterGameView,
    setView: commands.setAfterGameView,
  });
  // With typed input, `h` and `i` are typed into the footer during the game;
  // after it, the footer has no input, so they work as single keys.
  useGameEndKeys({ isActive: inputs.gameEndKeys, onKey: onEndKey });
};

/**
 * Everything the game screen renders and every key handler it runs. The
 * screen only draws what this returns.
 */
const useGameScreen = () => {
  const config = useRouteState(ROUTES.game);
  // A board wider than the terminal breaks the frame: the game does not
  // start, and a running game stops when the window narrows. The error then
  // stays until the screen is left.
  const [variantSize] = useState(() => getVariantDescriptor(config.variant));
  const size = { ...variantSize, showNumbers: useShowFieldNumbers(config.mode) };
  const { tooNarrow, setTooNarrow } = useInitialTerminalFit(size);
  const engine = useGameEngine(
    () => createGameEngine(config),
    tooNarrow === null,
  );
  const showHistory = useSettingsShowHistory();
  const arrowNav = useSettingsArrowNav();
  const { gameState, ui, commands, makeInteraction, submitInput } =
    useGameViewModel(engine);
  const { isGameOver, canSelectFields, canShowHistory, canForfeit } =
    getGameControls(gameState, showHistory);
  const terminal = useStopWhenTooNarrow({
    engine,
    size,
    tooNarrow,
    setTooNarrow,
    restart: commands.restart,
  });

  const { rankedSummary: summary, variant } = gameState;
  const { result, playAgain } = useRankedEnd(summary, commands, terminal.restart);

  // Which key handlers may read keys; see getActiveInputs.
  const inputs = getActiveInputs({
    canForfeit,
    forfeitConfirming: ui.forfeitConfirming,
    isStopped: tooNarrow !== null,
    isGameOver,
    arrowNav,
    isHistoryModeOn: ui.historyMode,
    isSummaryShown: result.isSummaryShown,
    isPromptOpen: result.isPromptOpen,
    isHoldingLeave: result.isHoldingLeave,
  });

  useGameScreenKeys({
    engine,
    ui,
    commands,
    inputs,
    isBoardActive: !isGameOver && canSelectFields,
    onEndKey: makeInteraction,
  });

  const afterGameView = getAfterGameView(
    result.isSummaryShown,
    ui.afterGameView,
  );

  return {
    tooNarrowLines: tooNarrow && getTooNarrowLines(size, tooNarrow),
    view: {
      gameState,
      ui,
      setupLabel: getGameSetupLabel(config),
      getTurnElapsedMs: engine.getTurnElapsedMs,
      afterGameView,
      boardNotice: terminal.fits ? null : getHiddenBoardNotice(size),
    },
    afterGame: {
      view: afterGameView,
      summary,
      result,
      boardLabel: `${variant.rows}×${variant.columns}`,
      levelLabels: RANKED_LEVEL_DETAILS,
    },
    footer: {
      phase: gameState.phase,
      cellCount: gameState.board.length,
      historyLength: gameState.history.length,
      isHistoryModeOn: ui.historyMode,
      showHistory: canShowHistory,
      canSelectFields,
      exitHint: canForfeit ? "esc Give up" : undefined,
      question: inputs.isForfeitOpen ? "Give up this game?" : null,
      ...getEndFooterProps({
        isRankedEnd: summary !== null,
        isPromptOpen: result.isPromptOpen,
        isHoldingLeave: result.isHoldingLeave,
        isPlayAgainUnlocked: playAgain.isUnlocked,
        confirmPlayAgain: playAgain.confirm,
        restart: terminal.restart,
      }),
      onSubmit: submitInput,
    },
  };
};

export const Game = () => {
  const { tooNarrowLines, view, afterGame, footer } = useGameScreen();

  if (tooNarrowLines) return <TerminalTooNarrow lines={tooNarrowLines} />;

  return (
    <>
      <GameView {...view} afterGameContent={<RankedAfterGame {...afterGame} />} />
      <GameFooter {...footer} />
    </>
  );
};
