import type { GameRouteState } from "./routeState";

export const ROUTES = {
  home: "/",
  settings: "/settings",
  gameMode: "/game-mode",
  game: "/game",
  about: "/about",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Navigation state required by a route. */
export type RouteState = {
  [ROUTES.game]: GameRouteState;
};

// export type RouteName = keyof typeof ROUTES;
