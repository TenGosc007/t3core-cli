import type {
  BoardRouteState,
  DifficultyRouteState,
  FirstPlayerRouteState,
  GameRouteState,
  LevelRouteState,
  RoomRouteState,
} from "./routeState";

export const ROUTES = {
  home: "/",
  settings: "/settings",
  gameType: "/game-type",
  gameMode: "/game-mode",
  board: "/board",
  difficulty: "/difficulty",
  firstPlayer: "/first-player",
  level: "/level",
  online: "/online",
  joinRoom: "/join-room",
  room: "/room",
  game: "/game",
  records: "/records",
  about: "/about",
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Navigation state required by a route. */
export type RouteState = {
  [ROUTES.board]: BoardRouteState;
  [ROUTES.difficulty]: DifficultyRouteState;
  [ROUTES.firstPlayer]: FirstPlayerRouteState;
  [ROUTES.level]: LevelRouteState;
  [ROUTES.room]: RoomRouteState;
  [ROUTES.game]: GameRouteState;
};

/** A route with its state, for navigation decided at runtime. */
export type RouteTarget = {
  [P in RoutePath]: P extends keyof RouteState
    ? { path: P; state: RouteState[P] }
    : { path: P };
}[RoutePath];
