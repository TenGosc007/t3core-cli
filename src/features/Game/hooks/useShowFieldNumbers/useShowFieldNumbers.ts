import type { GameConfig, ONLINE_MODE } from "../../engine/types";

import { useSettingsArrowNav } from "@/services/settings";

import { GAME_MODE } from "../../engine/types";

/**
 * Whether the board numbers its empty fields: only where the user types a
 * number. Arrow keys need none, and in AI vs AI the user only watches. Without
 * numbers every cell is narrower; see `getCellLabelWidth`.
 */
export const useShowFieldNumbers = (
  mode: GameConfig["mode"] | typeof ONLINE_MODE,
): boolean => !useSettingsArrowNav() && mode !== GAME_MODE.aivsai;
