import type { GameModeOption } from "../constants/gameModeOptions";

import { getModeTarget, useNavigateTo } from "@/navigation";

export const useGameModeNavigation = () => {
  const navigateTo = useNavigateTo();

  const selectGameMode = (option: GameModeOption) => {
    navigateTo(getModeTarget(option.mode));
  };

  return { selectGameMode };
};
