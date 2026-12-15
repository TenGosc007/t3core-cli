import { describe, expect, it } from "vitest";

import { getCategoryIndex, RECORD_CATEGORIES } from "@/features/Records/constants/recordCategories";
import { getNextCategoryIndex } from "@/features/Records/utils/getNextCategoryIndex";
import { recordCategoryInputSchema } from "@/features/Records/validation/recordCategoryInputSchema";

const LEFT = { leftArrow: true, rightArrow: false };
const RIGHT = { leftArrow: false, rightArrow: true };

describe("RECORD_CATEGORIES", () => {
  it("lists every board from the smallest, each with Challenger then Master", () => {
    expect(RECORD_CATEGORIES.map(({ boardLabel, level }) => `${boardLabel} ${level}`)).toEqual([
      "5×5 challenger",
      "5×5 master",
      "7×7 challenger",
      "7×7 master",
      "15×15 challenger",
      "15×15 master",
    ]);
  });

  it("uses the table keys of finished games", () => {
    expect(RECORD_CATEGORIES[3]?.key).toBe("five-in-row-7x7/master-v1");
  });
});

describe("getCategoryIndex", () => {
  it("finds the category played last", () => {
    expect(getCategoryIndex("gomoku-15x15/challenger-v1")).toBe(4);
  });

  it("opens 7×7 Master when nothing was played or the key is unknown", () => {
    expect(getCategoryIndex(null)).toBe(3);
    expect(getCategoryIndex("five-in-row-7x7/master-v0")).toBe(3);
  });
});

describe("getNextCategoryIndex", () => {
  it("wraps around at both ends", () => {
    expect(getNextCategoryIndex(0, 6, LEFT)).toBe(5);
    expect(getNextCategoryIndex(5, 6, RIGHT)).toBe(0);
    expect(getNextCategoryIndex(2, 6, RIGHT)).toBe(3);
  });

  it("ignores other keys", () => {
    expect(getNextCategoryIndex(2, 6, { leftArrow: false, rightArrow: false })).toBeNull();
  });
});

describe("recordCategoryInputSchema", () => {
  it("accepts the numbers 1 to 6", () => {
    expect(recordCategoryInputSchema.safeParse("1").success).toBe(true);
    expect(recordCategoryInputSchema.safeParse("6").success).toBe(true);
    expect(recordCategoryInputSchema.safeParse("0").success).toBe(false);
    expect(recordCategoryInputSchema.safeParse("7").success).toBe(false);
  });
});
