import { describe, expect, it } from "vitest";

import { getGameInputSchema } from "@/features/Game/validation/gameInputSchema";
import { historyInputSchema } from "@/features/Game/validation/historyInputSchema";
import { SETTINGS_OPTIONS } from "@/features/Settings/constants/settingsOptions";
import { settingsInputSchema } from "@/features/Settings/validation/settingsInputSchema";

describe("getGameInputSchema", () => {
  describe("while the user plays", () => {
    const schema = getGameInputSchema(true, 9);

    it("accepts numbers 1-9", () => {
      for (let i = 1; i <= 9; i++) {
        expect(schema.safeParse(i).success).toBe(true);
      }
    });

    it("accepts string numbers", () => {
      expect(schema.safeParse("5").success).toBe(true);
    });

    it("accepts 'i' and 'h'", () => {
      expect(schema.safeParse("i").success).toBe(true);
      expect(schema.safeParse("h").success).toBe(true);
    });

    it("rejects 0 and 10", () => {
      expect(schema.safeParse(0).success).toBe(false);
      expect(schema.safeParse(10).success).toBe(false);
    });

    it("rejects other letters", () => {
      expect(schema.safeParse("x").success).toBe(false);
    });
  });

  describe.each([25, 49])("on a board with %i cells", (cells) => {
    const schema = getGameInputSchema(true, cells);

    it("accepts every field number", () => {
      expect(schema.safeParse("1").success).toBe(true);
      expect(schema.safeParse(String(cells)).success).toBe(true);
    });

    it("rejects the number after the last field", () => {
      expect(schema.safeParse(String(cells + 1)).success).toBe(false);
    });
  });

  describe("while the user watches", () => {
    const schema = getGameInputSchema(false, 9);

    it("accepts 'i' and 'h'", () => {
      expect(schema.safeParse("i").success).toBe(true);
      expect(schema.safeParse("h").success).toBe(true);
    });

    it("rejects field numbers", () => {
      expect(schema.safeParse("5").success).toBe(false);
    });
  });
});

describe("historyInputSchema", () => {
  const schema = historyInputSchema(5);

  it("accepts numbers 0-5", () => {
    for (let i = 0; i <= 5; i++) {
      expect(schema.safeParse(i).success).toBe(true);
    }
  });

  it("rejects number > movesCount", () => {
    expect(schema.safeParse(6).success).toBe(false);
  });

  it("accepts 'i' and 'h'", () => {
    expect(schema.safeParse("i").success).toBe(true);
    expect(schema.safeParse("h").success).toBe(true);
  });
});

describe("settingsInputSchema", () => {
  it("accepts numbers 1 to SETTINGS_OPTIONS.length", () => {
    for (let i = 1; i <= SETTINGS_OPTIONS.length; i++) {
      expect(settingsInputSchema.safeParse(i).success).toBe(true);
    }
  });

  it("rejects 0", () => {
    expect(settingsInputSchema.safeParse(0).success).toBe(false);
  });

  it("rejects number > options length", () => {
    expect(settingsInputSchema.safeParse(SETTINGS_OPTIONS.length + 1).success).toBe(false);
  });
});
