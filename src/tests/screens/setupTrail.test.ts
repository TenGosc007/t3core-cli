import { describe, expect, it } from "vitest";

import { getBoardVariantChoices } from "@/features/BoardVariant";
import { CLI_VARIANTS } from "@/features/Game/engine/types";
import { getGameSetupLabel, getSetupTrail } from "@/screens/setupTrail";

describe("getSetupTrail", () => {
  it.each([
    ["the game mode screen", { gameType: "casual" }, ["🎮 Casual"]],
    ["the casual board screen", { mode: "ai" }, ["🎮 Casual", "Player vs AI"]],
    ["the ranked board screen", { mode: "ranked" }, ["🏆 Ranked"]],
    [
      "the difficulty screen",
      { mode: "aivsai", variant: "five-in-row-7x7" },
      ["🎮 Casual", "AI vs AI", "7×7"],
    ],
    [
      "the who starts screen",
      { mode: "ai", variant: "gomoku-15x15", difficulty: "normal" },
      ["🎮 Casual", "Player vs AI", "15×15", "Normal"],
    ],
    [
      "the level screen",
      { mode: "ranked", variant: "gomoku-15x15" },
      ["🏆 Ranked", "15×15"],
    ],
  ] as const)("lists the choices made before %s", (_, choices, trail) => {
    expect(getSetupTrail(choices)).toEqual(trail);
  });

  it("names every board as its option does", () => {
    const { options } = getBoardVariantChoices("casual");
    for (const variant of CLI_VARIANTS) {
      const option = options.find((item) => item.variant === variant);
      expect(getSetupTrail({ mode: "pvp", variant }).at(-1)).toBe(option?.label);
    }
  });
});

describe("getGameSetupLabel", () => {
  it("names the user's symbol against the AI", () => {
    expect(
      getGameSetupLabel({
        mode: "ai",
        variant: "five-in-row-7x7",
        difficulty: "normal",
        humanSymbol: "X",
      }),
    ).toBe("🎮 Casual · Player vs AI · 7×7 · Normal · You play X");
  });

  it("shows Player vs Player and AI vs AI without a symbol", () => {
    expect(getGameSetupLabel({ mode: "pvp", variant: "classic-3x3" })).toBe(
      "🎮 Casual · Player vs Player · 3×3",
    );
    expect(
      getGameSetupLabel({ mode: "aivsai", variant: "four-in-row-5x5", difficulty: "hard" }),
    ).toBe("🎮 Casual · AI vs AI · 5×5 · Hard");
  });

  it("shows the board and level of a ranked game", () => {
    expect(getGameSetupLabel({ mode: "ranked", variant: "gomoku-15x15", level: "master" })).toBe(
      "🏆 Ranked · 15×15 · 👑 Master",
    );
  });
});
