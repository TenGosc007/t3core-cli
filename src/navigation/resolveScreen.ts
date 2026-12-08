import { ROUTES, type RoutePath } from "./types";

// Accepts any casing and separators: gameMode, game-mode, GAME_MODE.
const normalizeScreenName = (name: string) =>
  name.toLowerCase().replace(/[^a-z]/g, "");

const SCREEN_ROUTES = new Map<string, RoutePath>(
  Object.entries(ROUTES).map(([name, path]) => [
    normalizeScreenName(name),
    path,
  ]),
);

/** Route for a --screen value; unknown names fall back to home. */
export const resolveScreen = (name: string): RoutePath =>
  SCREEN_ROUTES.get(normalizeScreenName(name)) ?? ROUTES.home;
