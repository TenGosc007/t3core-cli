import type { RankedLevelOption } from "../constants/rankedLevelOptions";

import { getRankedCategory } from "@/features/Game/engine/gameEngine";
import {
  ROUTES,
  getLevelTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";
import { useRankingsStore } from "@/services/rankings";

export const useRankedLevelNavigation = () => {
  const state = useRouteState(ROUTES.level);
  const navigateTo = useNavigateTo();
  const setLastCategory = useRankingsStore((store) => store.setLastCategory);

  // The Records screen opens the category of the game chosen last.
  const selectLevel = (option: RankedLevelOption) => {
    setLastCategory(getRankedCategory(state.variant, option.level));
    navigateTo(getLevelTarget(state, option.level));
  };

  return { selectLevel };
};
