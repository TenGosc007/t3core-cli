import type { BoardVariantOption } from "../constants/boardVariantOptions";

import {
  ROUTES,
  getBoardTarget,
  useNavigateTo,
  useRouteState,
} from "@/navigation";

export const useBoardVariantNavigation = () => {
  const state = useRouteState(ROUTES.board);
  const navigateTo = useNavigateTo();

  const selectBoardVariant = (option: BoardVariantOption) => {
    navigateTo(getBoardTarget(state, option.variant));
  };

  return { selectBoardVariant };
};
