import { describe, expect, it } from "vitest";

import {
  getHiddenEntriesText,
  getHistoryWindow,
} from "@/features/Game/components/HistoryList/getHistoryWindow";

describe("getHistoryWindow", () => {
  it.each([
    ["a list that fits", 7, 6, 0, 7],
    ["the end, where history opens", 20, 19, 13, 20],
    ["the middle, around the selected entry", 20, 10, 7, 14],
    ["the start", 20, 0, 0, 7],
  ])("shows %s", (_name, count, selected, start, end) => {
    expect(getHistoryWindow(count, selected)).toEqual({ start, end });
  });
});

describe("getHiddenEntriesText", () => {
  it("counts the hidden entries", () => {
    expect(getHiddenEntriesText("↑", 0, 12, true)).toBe("↑ 13 more");
  });

  it("names their numbers with typed input", () => {
    expect(getHiddenEntriesText("↑", 0, 12, false)).toBe("↑ 13 more (0-12)");
    expect(getHiddenEntriesText("↓", 19, 19, false)).toBe("↓ 1 more (19)");
  });

  it("keeps an empty line when nothing is hidden", () => {
    expect(getHiddenEntriesText("↓", 20, 19, true)).toBe(" ");
  });
});
