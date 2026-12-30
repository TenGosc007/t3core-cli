import { TicTacToe } from "t3core";
import { describe, expect, it } from "vitest";

import { getBoardVariantChoices } from "@/features/BoardVariant";
import {
  DEFAULT_DIFFICULTY_INDEX,
  DIFFICULTY_OPTIONS,
} from "@/features/Difficulty";
import { getFirstPlayerOptions, resolveHumanSymbol } from "@/features/FirstPlayer";
import { GAME_MODE_OPTIONS } from "@/features/GameMode";
import { GAME_TYPE_OPTIONS } from "@/features/GameType";
import { RANKED_LEVEL_OPTIONS } from "@/features/RankedLevel";

describe("GAME_TYPE_OPTIONS", () => {
  it("offers Casual, Ranked, then Online", () => {
    expect(GAME_TYPE_OPTIONS.map((option) => option.gameType)).toEqual([
      "casual",
      "ranked",
      "online",
    ]);
  });
});

describe("getBoardVariantChoices", () => {
  it("offers the boards larger than 3×3 in Ranked, 7×7 first", () => {
    const { options, initialIndex } = getBoardVariantChoices("ranked");
    expect(options.map((option) => option.label)).toEqual([
      "5×5",
      "7×7",
      "15×15",
    ]);
    expect(options[initialIndex]?.variant).toBe("five-in-row-7x7");
  });
});

describe("RANKED_LEVEL_OPTIONS", () => {
  it("offers Challenger, then Master", () => {
    expect(
      RANKED_LEVEL_OPTIONS.map(({ label, level }) => [label, level]),
    ).toEqual([
      ["🔥 Challenger", "challenger"],
      ["👑 Master", "master"],
    ]);
  });
});

describe("GAME_MODE_OPTIONS", () => {
  it("offers PvP, AI and AI vs AI", () => {
    expect(GAME_MODE_OPTIONS.map((option) => option.mode)).toEqual([
      "pvp",
      "ai",
      "aivsai",
    ]);
  });
});

const { options: BOARD_VARIANT_OPTIONS, initialIndex: DEFAULT_BOARD_VARIANT_INDEX } =
  getBoardVariantChoices("casual");

describe("casual board choices", () => {
  it("offers single boards smallest first, then Ultimate and vanishing symbols", () => {
    expect(BOARD_VARIANT_OPTIONS.map((option) => option.label)).toEqual([
      "3×3",
      "5×5",
      "7×7",
      "15×15",
      "9×9 Ultimate",
      "3×3 Vanishing",
      "5×5 Vanishing",
      "7×7 Vanishing",
    ]);
  });

  it("preselects the classic board", () => {
    expect(BOARD_VARIANT_OPTIONS[DEFAULT_BOARD_VARIANT_INDEX]?.variant).toBe(
      "classic-3x3",
    );
  });

  const WORDS = ["", "", "", "three", "four", "five"];

  it.each(BOARD_VARIANT_OPTIONS)(
    "describes the size, line length and symbol limit of $variant",
    ({ variant, label, description }) => {
      const { rows, columns, winLength, markLimit, smallBoards } = TicTacToe.getCapabilities({
        variant,
      }).variant;
      if (smallBoards !== null) {
        expect(label).toBe(`${rows}×${columns} Ultimate`);
        expect(description).toContain(`${smallBoards.rows}×${smallBoards.columns} boards`);
        expect(description).toContain(`${WORDS[winLength]} boards in a row`);
        return;
      }
      const suffix = markLimit === null ? "" : " Vanishing";
      expect(label).toBe(`${rows}×${columns}${suffix}`);
      if (markLimit !== null) {
        expect(description).toContain(`your ${markLimit} latest symbols`);
      }
      expect(description?.toLowerCase()).toContain(`${WORDS[winLength]} in a row`);
    },
  );
});

describe("DIFFICULTY_OPTIONS", () => {
  it("lists easy, normal and hard, easiest first", () => {
    expect(DIFFICULTY_OPTIONS.map((option) => option.label)).toEqual([
      "Easy",
      "Normal",
      "Hard",
    ]);
  });

  it("preselects normal", () => {
    expect(DIFFICULTY_OPTIONS[DEFAULT_DIFFICULTY_INDEX].difficulty).toBe(
      "normal",
    );
  });
});

describe("getFirstPlayerOptions", () => {
  it.each([
    ["ai", "AI"],
    ["online", "Opponent"],
  ] as const)("names the opponent of the %s mode %s", (mode, label) => {
    expect(getFirstPlayerOptions(mode)[1]?.label).toBe(label);
  });

  it("offers the user, the opponent and a coin toss", () => {
    expect(getFirstPlayerOptions("ai").map((option) => option.firstPlayer)).toEqual([
      "human",
      "opponent",
      "random",
    ]);
  });
});

describe("resolveHumanSymbol", () => {
  it("gives the user O when the user starts", () => {
    expect(resolveHumanSymbol("human")).toBe("O");
  });

  it("gives the user X when the AI starts", () => {
    expect(resolveHumanSymbol("opponent")).toBe("X");
  });

  it.each([
    [0, "O"],
    [0.49, "O"],
    [0.5, "X"],
    [0.99, "X"],
  ] as const)("tosses a coin: %f gives %s", (value, symbol) => {
    expect(resolveHumanSymbol("random", () => value)).toBe(symbol);
  });
});
