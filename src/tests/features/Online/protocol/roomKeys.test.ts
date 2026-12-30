import { describe, expect, it } from "vitest";

import { generateRoomCode } from "@/features/Online/protocol/roomCode";
import { deriveRoomKeys } from "@/features/Online/protocol/roomKeys";

const CODE = "ABCDEFGHJKMNPQRS";

describe("deriveRoomKeys", () => {
  // Computed with a separate HKDF (RFC 5869) in Python. A change here means
  // that players of different releases no longer find each other.
  it("matches the fixed values", () => {
    const { topicId, senderKeys } = deriveRoomKeys(CODE);
    expect(topicId).toBe("1b7c64f75e6b22e17227bc8fed143346");
    expect(senderKeys.host.toString("hex")).toBe(
      "d1a7e7f73d093715b5609138bc2378498d1f2c47c9d86a5a126bdfc2101fb3ff",
    );
    expect(senderKeys.guest.toString("hex")).toBe(
      "4e0683fddfa785d9ab05145c7fd0d57a6c070ae1f5fea0a8e082d69b25d3ceeb",
    );
  });

  it("gives the same room for every way to type the code", () => {
    expect(deriveRoomKeys("abcd-efgh-jkmn-pqrs")).toEqual(deriveRoomKeys(CODE));
  });

  it("gives another room for another code", () => {
    const first = deriveRoomKeys(CODE);
    const second = deriveRoomKeys(generateRoomCode());
    expect(second.topicId).not.toBe(first.topicId);
    expect(second.senderKeys.host).not.toEqual(first.senderKeys.host);
  });

  it("refuses something else than a code without repeating it", () => {
    expect(() => deriveRoomKeys("my-secret")).toThrow(/^Not a room code$/);
  });
});
