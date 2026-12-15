import type { GameEngine } from "../../engine/gameEngine";

type LifecycleEngine = Pick<GameEngine, "start" | "stop" | "dispose">;

export type EngineLifecycle = {
  /** Cancels a pending disposal and, unless `start` is false, starts the game. */
  mount: (start?: boolean) => void;
  unmount: () => void;
};

/**
 * Binds an engine to a mounted view. In development, StrictMode unmounts and
 * remounts every effect once. Unmount therefore pauses the game and defers
 * disposal; an immediate remount cancels it and resumes the same game, while
 * a real unmount disposes the engine on the next tick.
 */
export const createEngineLifecycle = (
  engine: LifecycleEngine,
): EngineLifecycle => {
  let pendingDispose: ReturnType<typeof setTimeout> | null = null;

  return {
    mount: (start = true) => {
      if (pendingDispose !== null) {
        clearTimeout(pendingDispose);
        pendingDispose = null;
      }
      if (start) void engine.start();
    },
    unmount: () => {
      engine.stop();
      pendingDispose = setTimeout(() => {
        pendingDispose = null;
        engine.dispose();
      }, 0);
    },
  };
};
