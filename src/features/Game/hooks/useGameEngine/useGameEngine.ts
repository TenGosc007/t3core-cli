import type { GameEngine } from "../../engine/gameEngine";

import { useEffect, useState } from "react";

import { createEngineLifecycle } from "./createEngineLifecycle";

/**
 * Keeps one engine for the mounted screen; the first `createEngine` counts.
 * @param start - False keeps the game from starting when the screen mounts,
 *   such as when the board does not fit the terminal. Read once.
 */
export const useGameEngine = (
  createEngine: () => GameEngine,
  start = true,
): GameEngine => {
  // Lazy init — construction makes no moves and allocates no AI resources or
  // subscriptions, so a second call by StrictMode in development is harmless.
  const [engine] = useState(createEngine);
  const [lifecycle] = useState(() => createEngineLifecycle(engine));
  const [startOnMount] = useState(start);

  useEffect(() => {
    lifecycle.mount(startOnMount);
    return lifecycle.unmount;
  }, [lifecycle, startOnMount]);

  return engine;
};
