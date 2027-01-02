import type { GameEngine } from "../../engine/gameEngine";
import type {
  AfterGameView,
  Direction,
  UIAction,
  UIState,
} from "../../reducers/gameReducer";
import type { GameCommands } from "./types";
import type { Dispatch } from "react";

import { useCallback, useEffect, useRef } from "react";

import { beep } from "@/services/settings";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { getMoveError } from "../../validation/getMoveError";
import { getHistoryToggle } from "./getHistoryToggle";

type UseGameCommandsProps = {
  engine: GameEngine;
  ui: UIState;
  dispatch: Dispatch<UIAction>;
};

// Commands read engine.getSnapshot() when they run, so they never act on a
// stale render while an AI move is in progress.
export const useGameCommands = ({
  engine,
  ui,
  dispatch,
}: UseGameCommandsProps): GameCommands => {
  const restart = useCallback(() => {
    void engine.restart();
    dispatch({ type: "RESET", board: engine.getSnapshot().variant });
  }, [engine, dispatch]);

  const toggleHistory = useCallback(() => {
    const { history, phase, mode, ranked, online } = engine.getSnapshot();
    const toggle = getHistoryToggle({
      showHistory: useSettingsStore.getState().showHistory,
      isHistoryModeOn: ui.historyMode,
      phase,
      historyLength: history.length,
      isAutoPlay: mode === "aivsai",
      isRanked: ranked !== null,
      isOnline: online !== null,
    });

    if (toggle.type === "error") {
      dispatch({ type: "SET_ERROR", error: toggle.error });
      return;
    }
    beep();
    dispatch({ type: "TOGGLE_HISTORY", count: history.length });
  }, [engine, ui.historyMode, dispatch]);

  const toggleInfo = useCallback(
    () => dispatch({ type: "TOGGLE_INFO" }),
    [dispatch],
  );

  const setForfeitConfirm = useCallback(
    (confirming: boolean) => {
      beep();
      dispatch({ type: "SET_FORFEIT_CONFIRM", confirming });
    },
    [dispatch],
  );

  const setAfterGameView = useCallback(
    (view: AfterGameView) => {
      beep();
      dispatch({ type: "SET_AFTER_GAME_VIEW", view });
    },
    [dispatch],
  );

  // The error shown now. A move against the AI completes with the AI reply,
  // so it reads the error at that point: one shown while the AI was thinking
  // is cleared too. Clearing an error that is not shown would render the game
  // screen once more after every move.
  const inputError = useRef(ui.inputError);
  useEffect(() => {
    inputError.current = ui.inputError;
  }, [ui.inputError]);

  const makeMove = useCallback(
    (index: number) => {
      if (!engine.getSnapshot().canPlay) return;

      void engine.playMove(index).then((result) => {
        if (result.status === "success") {
          beep();
          if (inputError.current !== null) {
            dispatch({ type: "SET_ERROR", error: null });
          }
          return;
        }
        const error = getMoveError(
          result,
          index,
          engine.getSnapshot(),
          !useSettingsStore.getState().arrowNav,
        );
        if (error) dispatch({ type: "SET_ERROR", error });
      });
    },
    [engine, dispatch],
  );

  const resumeFromHistory = useCallback(
    (entryIndex: number) => {
      const entry = engine.getSnapshot().history[entryIndex];
      if (!entry) return;

      const result = engine.undoTo(entry.ply);
      beep();
      dispatch({ type: "EXIT_HISTORY" });
      if (result.status === "rejected") {
        dispatch({ type: "SET_ERROR", error: "Cannot return to that move" });
      }
    },
    [engine, dispatch],
  );

  const navigate = useCallback(
    (direction: Direction) =>
      dispatch({
        type: "NAVIGATE",
        direction,
        board: engine.getSnapshot().variant,
      }),
    [engine, dispatch],
  );

  const navigateHistory = useCallback(
    (direction: Direction) =>
      dispatch({
        type: "NAVIGATE_HISTORY",
        direction,
        count: engine.getSnapshot().history.length,
      }),
    [engine, dispatch],
  );

  return {
    makeMove,
    resumeFromHistory,
    navigate,
    navigateHistory,
    toggleInfo,
    toggleHistory,
    setForfeitConfirm,
    setAfterGameView,
    restart,
  };
};
