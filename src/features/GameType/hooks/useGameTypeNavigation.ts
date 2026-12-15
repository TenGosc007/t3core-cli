import type { GameTypeOption } from "../constants/gameTypeOptions";

import { getGameTypeTarget, useNavigateTo } from "@/navigation";

export const useGameTypeNavigation = () => {
  const navigateTo = useNavigateTo();

  const selectGameType = (option: GameTypeOption) => {
    navigateTo(getGameTypeTarget(option.gameType));
  };

  return { selectGameType };
};
