import type { GameEngine } from "../../engine/gameEngine";

import { useCallback, useReducer } from "react";

import { createInitialUIState, uiReducer } from "../../reducers/gameReducer";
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
