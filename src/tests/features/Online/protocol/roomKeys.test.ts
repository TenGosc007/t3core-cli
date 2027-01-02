import { describe, expect, it } from "vitest";

import { generateRoomCode } from "@/features/Online/protocol/roomCode";
import { deriveRoomKeys } from "@/features/Online/protocol/roomKeys";

const CODE = "ABCDEFGH";
const LONG_CODE = "ABCDEFGHJKMNPQRS";

describe("deriveRoomKeys", () => {
  // Computed separately in Python, with scrypt (RFC 7914) and HKDF (RFC 5869).
  // A change here means that players of different releases no longer find each
  // other.
  it("matches the fixed values", () => {
    const { topicId, senderKeys } = deriveRoomKeys(CODE);
    expect(topicId).toBe("2d7c00bbed0fe30c85aacf4077239bc2");
    expect(senderKeys.host.toString("hex")).toBe(
      "11bac080338a60356faf0953bf30f3b521e89bedb7610d2e3f1b777819f8d5f8",
    );
    expect(senderKeys.guest.toString("hex")).toBe(
      "9e195ebc610505fb84ec7fb56e8ccef869078b42067b4038b90c25894ac9fd78",
    );
  });

  it("keeps the values of version 5.0.0 for its longer codes", () => {
    const { topicId, senderKeys } = deriveRoomKeys(LONG_CODE);
    expect(topicId).toBe("1b7c64f75e6b22e17227bc8fed143346");
    expect(senderKeys.host.toString("hex")).toBe(
      "d1a7e7f73d093715b5609138bc2378498d1f2c47c9d86a5a126bdfc2101fb3ff",
    );
    expect(senderKeys.guest.toString("hex")).toBe(
      "4e0683fddfa785d9ab05145c7fd0d57a6c070ae1f5fea0a8e082d69b25d3ceeb",
    );
  });

  it("gives the same room for every way to type the code", () => {
    expect(deriveRoomKeys("abcd-efgh")).toEqual(deriveRoomKeys(CODE));
  });

  it("gives another room for another code", () => {
    const first = deriveRoomKeys(CODE);
    const second = deriveRoomKeys(generateRoomCode());
    expect(second.topicId).not.toBe(first.topicId);
    expect(second.senderKeys.host).not.toEqual(first.senderKeys.host);
  });

  it("refuses something else than a code without repeating it", () => {
    expect(() => deriveRoomKeys("my-secrets")).toThrow(/^Not a room code$/);
  });
});
