import type { GameConfig } from "../engine/gameEngine";

import { useEffect, useState } from "react";

import { type GameEngine, createGameEngine } from "../engine/gameEngine";

export const useGameEngine = (config: GameConfig): GameEngine => {
  // Lazy init — construction makes no moves, so it is safe during render.
  // The engine keeps the config it was mounted with.
  const [engine] = useState(() => createGameEngine(config));

  useEffect(() => {
    void engine.start();
    // Cancels pending AI work when the screen unmounts.
    return () => engine.dispose();
  }, [engine]);

  return engine;
};
