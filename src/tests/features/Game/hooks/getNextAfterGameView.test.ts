import { describe, expect, it } from "vitest";

import { getNextAfterGameView } from "@/features/Game/hooks/useAfterGameViewInput/getNextAfterGameView";

const LEFT = { leftArrow: true, rightArrow: false };
const RIGHT = { leftArrow: false, rightArrow: true };
const NONE = { leftArrow: false, rightArrow: false };

describe("getNextAfterGameView", () => {
  it("moves through the board, the summary and the records with the arrows", () => {
    expect(getNextAfterGameView("summary", "", LEFT)).toBe("board");
    expect(getNextAfterGameView("summary", "", RIGHT)).toBe("records");
    expect(getNextAfterGameView("records", "", LEFT)).toBe("summary");
  });

  it("stops at the first and the last view", () => {
    expect(getNextAfterGameView("board", "", LEFT)).toBeNull();
    expect(getNextAfterGameView("records", "", RIGHT)).toBeNull();
  });

  it("chooses a view by its number, for terminals without arrow keys", () => {
    expect(getNextAfterGameView("summary", "1", NONE)).toBe("board");
    expect(getNextAfterGameView("summary", "3", NONE)).toBe("records");
    expect(getNextAfterGameView("records", "2", NONE)).toBe("summary");
  });

  it("ignores the shown view's number and other keys", () => {
    expect(getNextAfterGameView("summary", "2", NONE)).toBeNull();
    expect(getNextAfterGameView("summary", "4", NONE)).toBeNull();
    expect(getNextAfterGameView("summary", "0", NONE)).toBeNull();
    expect(getNextAfterGameView("summary", "r", NONE)).toBeNull();
    expect(getNextAfterGameView("summary", "", NONE)).toBeNull();
  });
});
