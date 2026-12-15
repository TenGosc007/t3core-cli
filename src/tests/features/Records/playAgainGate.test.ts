import { describe, expect, it } from "vitest";

import { PLAY_AGAIN_QUIET_MS } from "@/features/Records/constants/recordsConstants";
import { isPlayAgainPress } from "@/features/Records/utils/playAgainGate";

describe("isPlayAgainPress", () => {
  it("ignores every press while locked", () => {
    expect(isPlayAgainPress({ isUnlocked: false, lastPressAt: null, now: 10_000 })).toBe(false);
  });

  it("accepts the first press after the lock", () => {
    expect(isPlayAgainPress({ isUnlocked: true, lastPressAt: null, now: 0 })).toBe(true);
  });

  it("accepts a press only after a quiet moment", () => {
    const lastPressAt = 1000;
    expect(isPlayAgainPress({ isUnlocked: true, lastPressAt, now: lastPressAt + PLAY_AGAIN_QUIET_MS - 1 })).toBe(false);
    expect(isPlayAgainPress({ isUnlocked: true, lastPressAt, now: lastPressAt + PLAY_AGAIN_QUIET_MS })).toBe(true);
  });
});
