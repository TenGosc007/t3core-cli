import { describe, expect, it } from "vitest";

import { getGameEndMessage } from "@/features/Game/components/GameFooter/getGameEndMessage";
import { getGameEndKey } from "@/features/Game/hooks/useGameEndKeys/getGameEndKey";

describe("getGameEndKey", () => {
  it.each(["h", "i"])("reads %s", (input) => {
    expect(getGameEndKey(input)).toBe(input);
  });

  it.each(["q", "H", "1", " ", ""])("ignores %j", (input) => {
    expect(getGameEndKey(input)).toBeNull();
  });
});

describe("getGameEndMessage", () => {
  it("lists history when it can open", () => {
    expect(getGameEndMessage("finished", true)).toBe(
      "Enter: play again · h: history · i: info · q: back",
    );
  });

  it("leaves history out when it cannot open, as in Ranked", () => {
    expect(getGameEndMessage("finished", false)).toBe("Enter: play again · i: info · q: back");
  });

  it("offers a restart after an AI failure", () => {
    expect(getGameEndMessage("error", false)).toBe("Enter: restart · i: info · q: back");
  });

  it.each(["human-turn", "ai-thinking", "idle"] as const)("is null while the game is %s", (phase) => {
    expect(getGameEndMessage(phase, true)).toBeNull();
  });
});
