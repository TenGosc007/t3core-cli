import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createGameEngine } from "@/features/Game/engine/gameEngine";
import { createEngineLifecycle } from "@/features/Game/hooks/useGameEngine/createEngineLifecycle";

const makeEngine = () => ({
  start: vi.fn(() =>
    Promise.resolve({ status: "success", value: undefined } as const),
  ),
  stop: vi.fn(() => ({ status: "success", value: undefined }) as const),
  dispose: vi.fn(),
});

describe("createEngineLifecycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts the engine on mount", () => {
    const engine = makeEngine();
    createEngineLifecycle(engine).mount();
    expect(engine.start).toHaveBeenCalledTimes(1);
  });

  it("does not start when told not to, as for a board too wide", () => {
    const engine = makeEngine();
    createEngineLifecycle(engine).mount(false);
    expect(engine.start).not.toHaveBeenCalled();
  });

  it("pauses on unmount and disposes on the next tick", () => {
    const engine = makeEngine();
    const lifecycle = createEngineLifecycle(engine);
    lifecycle.mount();

    lifecycle.unmount();

    expect(engine.stop).toHaveBeenCalledTimes(1);
    expect(engine.dispose).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(engine.dispose).toHaveBeenCalledTimes(1);
  });

  it("keeps the engine when remounted immediately, as in StrictMode", () => {
    const engine = makeEngine();
    const lifecycle = createEngineLifecycle(engine);

    lifecycle.mount();
    lifecycle.unmount();
    lifecycle.mount();
    vi.runAllTimers();

    expect(engine.dispose).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(2);
  });

  it("disposes after the final unmount following a remount", () => {
    const engine = makeEngine();
    const lifecycle = createEngineLifecycle(engine);

    lifecycle.mount();
    lifecycle.unmount();
    lifecycle.mount();
    lifecycle.unmount();
    vi.runAllTimers();

    expect(engine.dispose).toHaveBeenCalledTimes(1);
  });
});

describe("createEngineLifecycle with a real engine", () => {
  const nextTick = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("resumes the same game after a StrictMode remount", async () => {
    const engine = createGameEngine({ mode: "pvp", variant: "classic-3x3" });
    const lifecycle = createEngineLifecycle(engine);

    lifecycle.mount();
    lifecycle.unmount();
    lifecycle.mount();
    await nextTick();

    expect(engine.getSnapshot().phase).toBe("human-turn");
    expect((await engine.playMove(4)).status).toBe("success");
    engine.dispose();
  });

  it("disposes the game after a real unmount", async () => {
    const engine = createGameEngine({
      mode: "ai",
      variant: "classic-3x3",
      humanSymbol: "X",
      difficulty: "normal",
      seed: 1,
    });
    const lifecycle = createEngineLifecycle(engine);

    lifecycle.mount();
    lifecycle.unmount();
    await nextTick();

    expect(engine.getSnapshot().phase).toBe("disposed");
  });
});
