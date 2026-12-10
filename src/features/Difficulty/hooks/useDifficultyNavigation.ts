import type { DifficultyOption } from "../constants/difficultyOptions";

import {
  ROUTES,
  getDifficultyTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";

export const useDifficultyNavigation = () => {
  const state = useRouteState(ROUTES.difficulty);
  const navigateTo = useNavigateTo();

  const selectDifficulty = (option: DifficultyOption) => {
    navigateTo(getDifficultyTarget(state, option.difficulty));
  };

  return { mode: state.mode, selectDifficulty };
};
