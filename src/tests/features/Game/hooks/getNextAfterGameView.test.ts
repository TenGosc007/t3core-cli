import { describe, expect, it } from "vitest";

import { getNextAfterGameView } from "@/features/Game/hooks/useAfterGameViewInput/getNextAfterGameView";

const LEFT = { leftArrow: true, rightArrow: false };
const RIGHT = { leftArrow: false, rightArrow: true };
const NONE = { leftArrow: false, rightArrow: false };

describe("getNextAfterGameView", () => {
  it("moves through the board, the summary and the records", () => {
    expect(getNextAfterGameView("summary", LEFT)).toBe("board");
    expect(getNextAfterGameView("summary", RIGHT)).toBe("records");
    expect(getNextAfterGameView("records", LEFT)).toBe("summary");
  });

  it("stops at the first and the last view", () => {
    expect(getNextAfterGameView("board", LEFT)).toBeNull();
    expect(getNextAfterGameView("records", RIGHT)).toBeNull();
  });

  it("ignores other keys", () => {
    expect(getNextAfterGameView("summary", NONE)).toBeNull();
  });
});
