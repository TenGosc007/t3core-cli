import type { GamePosition, GameSnapshot } from "./engine/gameEngine";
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
  getDisplayedPosition,
  getLastOpponentMove,
  getSelectedCell,
  getUltimateCells,
  getWinningLines,
} from "./components/Board/boardAdapter";
import { GameInfo } from "./components/GameInfo";
import { GameMessages } from "./components/GameMessages";
import { PlayerPrompt } from "./components/PlayerPrompt";
import { getPromptedPlayer } from "./components/PlayerPrompt/getPromptedPlayer";
import { CurrentTurnClock } from "./components/TurnClock";
import { useAIThinkingIndicator } from "./hooks/useAIThinkingIndicator";
import { useShowFieldNumbers } from "./hooks/useShowFieldNumbers";
import { getPromptedBoardLabel } from "./utils/smallBoards";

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
  /** Shown below the board while something stops a running game. */
  notice?: string | null;
};

type GameBoardProps = Pick<GameProps, "gameState" | "ui"> & {
  /** The game's position, or the one previewed from history. */
  position: GamePosition;
  isAIThinking: boolean;
};

/** The board of a position, with its marks. */
const GameBoard = ({
  gameState,
  ui,
  position,
  isAIThinking,
}: GameBoardProps) => {
  const showNumbers = useShowFieldNumbers(gameState.mode);
  const { variant } = gameState;
  const ultimateCells = useMemo(
    () => getUltimateCells(position, variant),
    [position, variant],
  );

  return (
    <Board
      board={position.board}
      columns={variant.columns}
      smallBoards={variant.smallBoards}
      showNumbers={showNumbers}
      selectedCell={getSelectedCell(gameState, ui.selectedCell)}
      winningLines={getWinningLines(position)}
      highlightSelection={!ui.historyMode}
      lastOpponentMove={getLastOpponentMove(gameState, position.moves)}
      vanishing={position.vanishing}
      ultimateCells={ultimateCells}
      dimColor={ui.historyMode || isAIThinking}
    />
  );
};

export const Game = ({
  gameState,
  ui,
  setupLabel,
  getTurnElapsedMs,
  afterGameView = null,
  afterGameContent,
  boardNotice = null,
  notice = null,
}: GameProps) => {
  const arrowNav = useSettingsArrowNav();
  const isAIThinking = useAIThinkingIndicator(gameState);
  // Typed input selects an entry directly, so only arrow navigation previews.
  const previewIndex =
    ui.historyMode && arrowNav ? ui.historySelectedIndex : null;
  // A preview replays its moves; rebuild it only when the game or the
  // selected entry changes, so other renders keep the same position.
  const position = useMemo(
    () => getDisplayedPosition(gameState, previewIndex),
    [gameState, previewIndex],
  );
  // A preview names the player who would move next from there.
  const promptedPlayer =
    position === gameState
      ? getPromptedPlayer(gameState, isAIThinking)
      : position.currentPlayer;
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
            player={promptedPlayer}
            roles={gameState}
            isAIThinking={isAIThinking}
            place={getPromptedBoardLabel(position, promptedPlayer)}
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
          <GameBoard
            gameState={gameState}
            ui={ui}
            position={position}
            isAIThinking={isAIThinking}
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
          notice={notice}
          history={gameState.history}
          isInHistoryMode={ui.historyMode}
          historySelectedIndex={ui.historySelectedIndex}
        />
      </Container>
    </Box>
  );
};
