import type { UIState } from "./reducers/gameReducer";

import { Box } from "ink";

import { Container } from "@/components/Container";
import { useSettingsArrowNav } from "@/services/settings";

import { Board } from "./components/Board";
import { getDisplayedBoard } from "./components/Board/boardAdapter";
import { GameInfo } from "./components/GameInfo";
import { GameMessages } from "./components/GameMessages";
import { PlayerPrompt } from "./components/PlayerPrompt";
import { GAME_PHASE, type GameSnapshot } from "./engine/gameEngine";

type GameProps = {
  gameState: GameSnapshot;
  ui: UIState;
};

export const Game = ({ gameState, ui }: GameProps) => {
  const arrowNav = useSettingsArrowNav();
  // Typed input selects an entry directly, so only arrow navigation previews.
  const board = getDisplayedBoard(
    gameState,
    ui.historyMode && arrowNav ? ui.historySelectedIndex : null,
  );

  return (
    <Box flexDirection="column" width="100%">
      <GameInfo showInfo={ui.showInfo} />

      <Container justifyContent="center" marginTop={1} paddingBottom={0}>
        <PlayerPrompt
          currentPlayer={gameState.currentPlayer}
          humanSymbol={gameState.humanSymbol}
          isAIThinking={gameState.phase === GAME_PHASE.aiThinking}
        />
        <Board
          board={board}
          selectedCell={ui.selectedCell}
          dimColor={ui.historyMode}
        />
        <GameMessages
          gameStatus={gameState.gameStatus}
          humanSymbol={gameState.humanSymbol}
          engineError={gameState.error}
          inputError={ui.inputError}
          history={gameState.history}
          isInHistoryMode={ui.historyMode}
          historySelectedIndex={ui.historySelectedIndex}
        />
      </Container>
    </Box>
  );
};
