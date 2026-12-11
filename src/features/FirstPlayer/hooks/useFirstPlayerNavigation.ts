import type { FirstPlayerOption } from "../constants/firstPlayerOptions";

import {
  ROUTES,
  getFirstPlayerTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";

import { resolveHumanSymbol } from "../resolveHumanSymbol";

export const useFirstPlayerNavigation = () => {
  const state = useRouteState(ROUTES.firstPlayer);
  const navigateTo = useNavigateTo();

  const selectFirstPlayer = (option: FirstPlayerOption) => {
    const humanSymbol = resolveHumanSymbol(option.firstPlayer);
    navigateTo(getFirstPlayerTarget(state, humanSymbol));
  };

  return { selectFirstPlayer };
};
