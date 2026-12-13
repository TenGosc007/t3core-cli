import type {
  BoardRouteState,
  DifficultyRouteState,
  FirstPlayerRouteState,
  GameRouteState,
} from "./routeState";

export const ROUTES = {
  home: "/",
  settings: "/settings",
  gameMode: "/game-mode",
  board: "/board",
  difficulty: "/difficulty",
  firstPlayer: "/first-player",
  game: "/game",
  about: "/about",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Navigation state required by a route. */
export type RouteState = {
  [ROUTES.board]: BoardRouteState;
  [ROUTES.difficulty]: DifficultyRouteState;
  [ROUTES.firstPlayer]: FirstPlayerRouteState;
  [ROUTES.game]: GameRouteState;
};

/** A route with its state, for navigation decided at runtime. */
export type RouteTarget = {
  [P in RoutePath]: P extends keyof RouteState
    ? { path: P; state: RouteState[P] }
    : { path: P };
}[RoutePath];
