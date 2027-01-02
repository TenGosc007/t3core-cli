import type { CliVariant } from "@/features/Game/engine";
import type { CloseReason, Room } from "@/features/Online/session/types";

import { createOnlineEngine, ONLINE_MODE } from "@/features/Game/engine";
import { useArrowNavInput } from "@/features/Game/hooks/useArrowNavInput";
import { useGameEndKeys } from "@/features/Game/hooks/useGameEndKeys";
import { useGameEngine } from "@/features/Game/hooks/useGameEngine";
import { useGameViewModel } from "@/features/Game/hooks/useGameViewModel";
import { getGameControls } from "@/features/Game/hooks/useGameViewModel/getGameControls";
import { useShowFieldNumbers } from "@/features/Game/hooks/useShowFieldNumbers";
import {
  getHiddenBoardNotice,
  getRequiredColumns,
} from "@/features/Game/utils/terminalWidth";
import { useEndGameQuestion } from "@/features/Online/hooks/useEndGameQuestion";
import { useOpponentMoveBell } from "@/features/Online/hooks/useOpponentMoveBell";
import { createOnlineLink } from "@/features/Online/session/onlineLink";
import { getOnlineEnd, getOnlineNotice } from "@/features/Online/utils/gameTexts";
import { useGoBack } from "@/hooks/useGoBack";
import { useTerminalColumns } from "@/hooks/useTerminalColumns";
import { useSettingsArrowNav } from "@/services/settings";

import { Game as GameView } from "../features/Game";
import { GameFooter } from "../features/Game/components/GameFooter";
import { getActiveInputs } from "./gameScreenState";
import { getOnlineSetupLabel } from "./setupTrail";

type Props = {
  /** A room whose first game has started. The caller closes it. */
  room: Room;
  variant: CliVariant;
  /** Why the room is closed; null while it is open. */
  closeReason: CloseReason | null;
};

const useOnlineGame = ({ room, variant, closeReason }: Props) => {
  const engine = useGameEngine(() => createOnlineEngine(createOnlineLink(room)));
  const { gameState, ui, commands, makeInteraction, submitInput } =
    useGameViewModel(engine);
  const { online } = gameState;
  const { isGameOver, canForfeit } = getGameControls(gameState, false);
  const arrowNav = useSettingsArrowNav();
  // A narrow window only hides the board: the opponent is still playing.
  const size = {
    ...gameState.variant,
    showNumbers: useShowFieldNumbers(ONLINE_MODE),
  };
  const fits = useTerminalColumns() >= getRequiredColumns(size);
  const canSelectFields = fits && !isGameOver && (online?.isOpen ?? false);

  const question = useEndGameQuestion({
    room,
    game: gameState,
    canEnd: canForfeit,
  });
  const inputs = getActiveInputs({
    canForfeit,
    forfeitConfirming: question !== null,
    isStopped: false,
    isGameOver,
    arrowNav,
    isHistoryModeOn: false,
    isSummaryShown: false,
    isPromptOpen: false,
    isHoldingLeave: false,
  });
  useGoBack({ isActive: inputs.goBack });
  useArrowNavInput({
    ui,
    commands,
    isBoardActive: canSelectFields,
    isActive: inputs.arrowNav,
  });
  useGameEndKeys({ isActive: inputs.gameEndKeys, onKey: makeInteraction });
  useOpponentMoveBell(gameState);

  const end = online && getOnlineEnd(online);
  return {
    view: {
      gameState,
      ui,
      setupLabel: getOnlineSetupLabel(variant, online?.localSymbol),
      getTurnElapsedMs: engine.getTurnElapsedMs,
      boardNotice: fits ? null : getHiddenBoardNotice(size),
      notice: online && getOnlineNotice(online, closeReason),
    },
    footer: {
      phase: gameState.phase,
      cellCount: gameState.board.length,
      historyLength: gameState.history.length,
      canSelectFields,
      exitHint: canForfeit ? "esc Give up" : "esc Leave",
      question,
      endMessage: end?.message,
      isEndActive: end?.canOfferRematch,
      isEndReady: end?.canOfferRematch,
      onSubmit: submitInput,
      onRestart: commands.restart,
    },
  };
};

/** The game of an online room, shown on the room's screen. */
export const OnlineGame = (props: Props) => {
  const { view, footer } = useOnlineGame(props);
  return (
    <>
      <GameView {...view} />
      <GameFooter {...footer} />
    </>
  );
};
