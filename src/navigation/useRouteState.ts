import type { RouteState } from "./types";

import { useLocation } from "react-router";

import {
  parseBoardRouteState,
  parseDifficultyRouteState,
  parseFirstPlayerRouteState,
  parseGameRouteState,
  parseLevelRouteState,
  parseRoomRouteState,
} from "./routeState";
import { ROUTES } from "./types";

const ROUTE_STATE_PARSERS: {
  [P in keyof RouteState]: (state: unknown) => RouteState[P];
} = {
  [ROUTES.board]: parseBoardRouteState,
  [ROUTES.difficulty]: parseDifficultyRouteState,
  [ROUTES.firstPlayer]: parseFirstPlayerRouteState,
  [ROUTES.level]: parseLevelRouteState,
  [ROUTES.room]: parseRoomRouteState,
  [ROUTES.game]: parseGameRouteState,
};

/** Validated navigation state of the current route. */
export const useRouteState = <P extends keyof RouteState>(
  path: P,
): RouteState[P] => {
  const location = useLocation();
  return ROUTE_STATE_PARSERS[path](location.state);
};
