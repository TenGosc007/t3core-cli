import type { AIPlayerSummary } from "@/features/Game/engine/gameEngine";

import { describe, expect, it } from "vitest";

import { getAIEngineText } from "@/features/Game/components/GameInfo/getAIEngineText";

const alphaBeta: AIPlayerSummary = {
  engine: "alphabeta",
  difficulty: "hard",
  custom: null,
  seed: null,
};
const random: AIPlayerSummary = { engine: "random", difficulty: null, custom: null, seed: 3 };
const external = (provider?: string): AIPlayerSummary => ({
  engine: "external",
  difficulty: null,
  custom: null,
  seed: null,
  ...(provider === undefined ? {} : { provider }),
});

describe("getAIEngineText", () => {
  it("names nothing in a game between two people", () => {
    expect(getAIEngineText({ O: null, X: null })).toBeNull();
  });

  it("names the built-in engine of the AI player", () => {
    expect(getAIEngineText({ O: null, X: alphaBeta })).toBe("AI engine: alpha-beta search");
    expect(getAIEngineText({ O: random, X: null })).toBe("AI engine: random moves");
    expect(
      getAIEngineText({
        O: { engine: "mcts", difficulty: "normal", custom: null, seed: null },
        X: null,
      }),
    ).toBe("AI engine: Monte Carlo tree search");
  });

  it("names the provider of an external engine, when the snapshot has one", () => {
    expect(getAIEngineText({ O: null, X: external("deep") })).toBe(
      'AI engine: external engine "deep"',
    );
    // Snapshots stored by t3core 3.0 have no provider.
    expect(getAIEngineText({ O: null, X: external() })).toBe("AI engine: external engine");
  });

  it("names the engine once when both AI players use it", () => {
    expect(getAIEngineText({ O: alphaBeta, X: { ...alphaBeta, seed: 2 } })).toBe(
      "AI engine: alpha-beta search",
    );
  });

  it("names each symbol's engine when the two AI players differ", () => {
    expect(getAIEngineText({ O: alphaBeta, X: external("deep") })).toBe(
      'AI engines: X external engine "deep" · O alpha-beta search',
    );
  });
});
