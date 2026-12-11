import type { GameConfig } from "../../engine/gameEngine";

import { useEffect, useState } from "react";

import { type GameEngine, createGameEngine } from "../../engine/gameEngine";
import { createEngineLifecycle } from "./createEngineLifecycle";

export const useGameEngine = (config: GameConfig): GameEngine => {
  // Lazy init — construction makes no moves and allocates no AI resources,
  // so a second call by StrictMode in development is harmless. The engine
  // keeps the config it was mounted with.
  const [engine] = useState(() => createGameEngine(config));
  const [lifecycle] = useState(() => createEngineLifecycle(engine));

  useEffect(() => {
    lifecycle.mount();
    return lifecycle.unmount;
  }, [lifecycle]);

  return engine;
};
