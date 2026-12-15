import type { GameConfig } from "../../engine/gameEngine";

import { useEffect, useState } from "react";

import { type GameEngine, createGameEngine } from "../../engine/gameEngine";
import { createEngineLifecycle } from "./createEngineLifecycle";

/**
 * @param start - False keeps the game from starting when the screen mounts,
 *   such as when the board does not fit the terminal. Read once.
 */
export const useGameEngine = (config: GameConfig, start = true): GameEngine => {
  // Lazy init — construction makes no moves and allocates no AI resources,
  // so a second call by StrictMode in development is harmless. The engine
  // keeps the config it was mounted with.
  const [engine] = useState(() => createGameEngine(config));
  const [lifecycle] = useState(() => createEngineLifecycle(engine));
  const [startOnMount] = useState(start);

  useEffect(() => {
    lifecycle.mount(startOnMount);
    return lifecycle.unmount;
  }, [lifecycle, startOnMount]);

  return engine;
};
