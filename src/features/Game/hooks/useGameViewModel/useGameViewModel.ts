import type { GameEngine } from "../../engine/gameEngine";

import { useCallback, useReducer, useState } from "react";

import { createInitialUIState, uiReducer } from "../../reducers/gameReducer";
import { getCursorTarget } from "../../utils/smallBoards";
import { useGameStore } from "../useGameStore";
import { handleInteraction } from "./handleInteraction";
import { useGameCommands } from "./useGameCommands";

export const useGameViewModel = (engine: GameEngine) => {
  const gameState = useGameStore(engine);
  const [ui, dispatch] = useReducer(
    uiReducer,
    gameState.variant,
    createInitialUIState,
  );

  // On Ultimate, a new position moves the cursor into the small board to play
  // in: after a move, an AI reply or opening, and a return from history. It
  // waits for the user's turn, so it skips the board the AI plays in, and it
  // runs during the render, so no frame shows the cursor in the old place.
  const { canPlay, ultimate } = gameState;
  const [syncedUltimate, setSyncedUltimate] = useState(ultimate);
  if (canPlay && ultimate !== syncedUltimate) {
    setSyncedUltimate(ultimate);
    const cell = getCursorTarget(ui.selectedCell, gameState);
    if (cell !== null) dispatch({ type: "MOVE_CURSOR", cell });
  }

  const commands = useGameCommands({ engine, ui, dispatch });

  const makeInteraction = useCallback(
    (input: string) => handleInteraction(input, commands),
    [commands],
  );

  // Typed input: `h` or `i`, a field number, or in history an entry number.
  const { historyMode } = ui;
  const submitInput = useCallback(
    (value: string) => {
      makeInteraction(value);
      if (isNaN(+value)) return;
      if (historyMode) commands.resumeFromHistory(+value);
      else commands.makeMove(+value - 1);
    },
    [makeInteraction, historyMode, commands],
  );

  return { gameState, ui, commands, makeInteraction, submitInput };
};
