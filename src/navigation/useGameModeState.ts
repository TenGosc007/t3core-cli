import type { GameMode } from "@/features/Game/engine/types";

import { useLocation } from "react-router";

import { parseGameRouteState } from "./routeState";

export const useGameModeState = (): GameMode => {
  const location = useLocation();
  return parseGameRouteState(location.state).mode;
};
