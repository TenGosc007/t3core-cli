import type { UIState } from "../../reducers/gameReducer";
import type { GameCommands } from "../useGameViewModel/types";
import type { Key } from "ink";

import { INTERACTION_KEYS } from "../../constants/gameConstants";

type Commands = Pick<
  GameCommands,
  | "toggleInfo"
  | "toggleHistory"
  | "navigateHistory"
  | "resumeFromHistory"
  | "navigate"
  | "makeMove"
>;

const isConfirm = (input: string, key: Key) => key.return || input === " ";

export const handleInteractionKeys = (input: string, commands: Commands) => {
  if (input === INTERACTION_KEYS.INFO) commands.toggleInfo();
  if (input === INTERACTION_KEYS.HISTORY) commands.toggleHistory();
};

export const handleHistoryNav = (
  input: string,
  key: Key,
  ui: UIState,
  commands: Commands,
) => {
  if (key.upArrow) return commands.navigateHistory("up");
  if (key.downArrow) return commands.navigateHistory("down");
  if (isConfirm(input, key))
    return commands.resumeFromHistory(ui.historySelectedIndex);
};

export const handleBoardNav = (
  input: string,
  key: Key,
  ui: UIState,
  commands: Commands,
) => {
  if (key.upArrow) return commands.navigate("up");
  if (key.downArrow) return commands.navigate("down");
  if (key.leftArrow) return commands.navigate("left");
  if (key.rightArrow) return commands.navigate("right");
  if (isConfirm(input, key)) commands.makeMove(ui.selectedCell);
};

/**
 * @param isBoardActive - False once the game has ended, so Enter is left to
 *   the game-end footer instead of the board.
 */
export const handleArrowNavInput = (
  input: string,
  key: Key,
  ui: UIState,
  commands: Commands,
  isBoardActive = true,
) => {
  handleInteractionKeys(input, commands);
  if (ui.historyMode) return handleHistoryNav(input, key, ui, commands);

  if (isBoardActive) handleBoardNav(input, key, ui, commands);
};
