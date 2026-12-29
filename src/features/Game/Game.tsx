import type { GameSnapshot } from "./engine/gameEngine";
import type { AfterGameView, UIState } from "./reducers/gameReducer";
import type { ReactNode } from "react";

import { Box, Text } from "ink";
import { useMemo } from "react";

import { Container } from "@/components/Container";
import { useSettingsArrowNav } from "@/services/settings";

import { AfterGameTabs } from "./components/AfterGameTabs";
import { Board } from "./components/Board";
import {
  getBoardHeight,
  getDisplayedBoard,
  getLastAIMove,
  getSelectedCell,
  getVanishing,
  getWinningLines,
} from "./components/Board/boardAdapter";
import { GameInfo } from "./components/GameInfo";
import { GameMessages } from "./components/GameMessages";
import { PlayerPrompt } from "./components/PlayerPrompt";
import { getPromptedPlayer } from "./components/PlayerPrompt/getPromptedPlayer";
import { CurrentTurnClock } from "./components/TurnClock";
import { useAIThinkingIndicator } from "./hooks/useAIThinkingIndicator";

type GameProps = {
  gameState: GameSnapshot;
  ui: UIState;
  /**
   * Every setup choice, such as
   * "🎮 Casual · Player vs AI · 7×7 · Normal · You play O".
   */
  setupLabel: string;
  /** `GameEngine.getTurnElapsedMs`, which the turn clock of a timed game reads. */
  getTurnElapsedMs: () => number | null;
  /**
   * The view shown after a ranked game, once its summary appears; null
   * shows the game as usual. The tabs then replace the player prompt.
   */
  afterGameView?: AfterGameView | null;
  /** The summary or the records, shown instead of the board. */
  afterGameContent?: ReactNode;
  /** Shown instead of the board, such as when the window is too narrow. */
  boardNotice?: string | null;
};

export const Game = ({
  gameState,
  ui,
  setupLabel,
  getTurnElapsedMs,
  afterGameView = null,
  afterGameContent,
  boardNotice = null,
}: GameProps) => {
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
  // The board, or the notice that replaces it; the views after a ranked
  // game take its place otherwise.
  const showsBoard = afterGameView === null || afterGameView === "board";

  return (
    <Box flexDirection="column" width="100%">
      <GameInfo
        showInfo={ui.showInfo}
        variant={gameState.variant}
        players={gameState.players}
        setupLabel={setupLabel}
      />

      <Container justifyContent="center" marginTop={1} paddingBottom={0}>
        {afterGameView === null ? (
          <PlayerPrompt
            player={getPromptedPlayer(gameState, isAIThinking)}
            roles={gameState}
            isAIThinking={isAIThinking}
            clock={
              <CurrentTurnClock
                game={gameState}
                isAIThinkingShown={isAIThinking}
                readElapsedMs={getTurnElapsedMs}
              />
            }
          />
        ) : (
          <AfterGameTabs view={afterGameView} showNumbers={!arrowNav} />
        )}
        {showsBoard && boardNotice === null ? (
          <Board
            board={board}
            columns={gameState.variant.columns}
            selectedCell={getSelectedCell(gameState, ui.selectedCell)}
            winningLines={getWinningLines(gameState, board)}
            highlightSelection={!ui.historyMode}
            lastAIMove={getLastAIMove(gameState, board)}
            vanishing={getVanishing(gameState, board)}
            dimColor={ui.historyMode || isAIThinking}
          />
        ) : (
          <Box
            flexDirection="column"
            justifyContent="center"
            alignItems="center"
            minHeight={getBoardHeight(gameState.variant.rows)}
          >
            {showsBoard ? (
              <Text color="yellow">{boardNotice}</Text>
            ) : (
              afterGameContent
            )}
          </Box>
        )}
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
