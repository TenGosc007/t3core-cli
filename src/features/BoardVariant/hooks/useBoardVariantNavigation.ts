import type { BoardVariantOption } from "../constants/boardVariantOptions";

import {
  ROUTES,
  getBoardGameType,
  getBoardTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";

import { getBoardVariantChoices } from "../constants/boardVariantOptions";

export const useBoardVariantNavigation = () => {
  const state = useRouteState(ROUTES.board);
  const navigateTo = useNavigateTo();
  const gameType = getBoardGameType(state);

  const selectBoardVariant = (option: BoardVariantOption) => {
    const target = getBoardTarget(state, option.variant);
    if (target) navigateTo(target);
  };

  return { gameType, ...getBoardVariantChoices(gameType), selectBoardVariant };
};
