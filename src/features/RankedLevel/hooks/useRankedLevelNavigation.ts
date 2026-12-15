import type { RankedLevelOption } from "../constants/rankedLevelOptions";

import {
  ROUTES,
  getLevelTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";

export const useRankedLevelNavigation = () => {
  const state = useRouteState(ROUTES.level);
  const navigateTo = useNavigateTo();

  const selectLevel = (option: RankedLevelOption) => {
    navigateTo(getLevelTarget(state, option.level));
  };

  return { selectLevel };
};
