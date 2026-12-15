import type { GameSnapshot } from "./engine/gameEngine";
import type { UIState } from "./reducers/gameReducer";

import { Box } from "ink";
import { useMemo } from "react";

import { Container } from "@/components/Container";
import { useSettingsArrowNav } from "@/services/settings";

import { Board } from "./components/Board";
import {
  getDisplayedBoard,
  getSelectedCell,
  getWinningLines,
} from "./components/Board/boardAdapter";
import { GameInfo } from "./components/GameInfo";
import { GameMessages } from "./components/GameMessages";
import { PlayerPrompt } from "./components/PlayerPrompt";
import { getPromptedPlayer } from "./components/PlayerPrompt/getPromptedPlayer";
import { useAIThinkingIndicator } from "./hooks/useAIThinkingIndicator";

type GameProps = {
  gameState: GameSnapshot;
  ui: UIState;
  /** The ranked level, such as "🔥 Challenger"; null outside Ranked. */
  rankedLabel: string | null;
};

export const Game = ({ gameState, ui, rankedLabel }: GameProps) => {
  const arrowNav = useSettingsArrowNav();
  // Typed input selects an entry directly, so only arrow navigation previews.
  const previewIndex =
    ui.historyMode && arrowNav ? ui.historySelectedIndex : null;
  // A preview replays its moves; rebuild it only when the game or the
  // selected entry changes, so other renders keep the same board.
  const board = useMemo(
    () => getDisplayedBoard(gameState, previewIndex),
    [gameState, previewIndex],
  );
  const isAIThinking = useAIThinkingIndicator(gameState);

  return (
    <Box flexDirection="column" width="100%">
      <GameInfo
        showInfo={ui.showInfo}
        variant={gameState.variant}
        rankedLabel={rankedLabel}
      />

      <Container justifyContent="center" marginTop={1} paddingBottom={0}>
        <PlayerPrompt
          player={getPromptedPlayer(gameState, isAIThinking)}
          roles={gameState}
          isAIThinking={isAIThinking}
        />
        <Board
          board={board}
          columns={gameState.variant.columns}
          selectedCell={getSelectedCell(gameState, ui.selectedCell)}
          winningLines={getWinningLines(gameState, board)}
          highlightSelection={!ui.historyMode}
          dimColor={ui.historyMode || isAIThinking}
        />
        <GameMessages
          gameStatus={gameState.gameStatus}
          roles={gameState}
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
