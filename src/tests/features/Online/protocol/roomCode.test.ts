import { describe, expect, it } from "vitest";

import {
  formatRoomCode,
  generateRoomCode,
  parseRoomCode,
} from "@/features/Online/protocol/roomCode";

const CODE = "ABCDEFGH";
const LONG_CODE = "ABCDEFGHJKMNPQRS";

describe("generateRoomCode", () => {
  it("returns codes that parse back to themselves and do not repeat", () => {
    const codes = Array.from({ length: 500 }, generateRoomCode);
    for (const code of codes) expect(parseRoomCode(code)).toBe(code);
    expect(codes.every((code) => code.length === 8)).toBe(true);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("uses all 32 characters", () => {
    const characters = new Set(
      Array.from({ length: 500 }, generateRoomCode).join(""),
    );
    expect(characters.size).toBe(32);
  });
});

describe("formatRoomCode", () => {
  it("groups the characters by four", () => {
    expect(formatRoomCode(CODE)).toBe("ABCD-EFGH");
    expect(formatRoomCode(LONG_CODE)).toBe("ABCD-EFGH-JKMN-PQRS");
  });

  it("is undone by parseRoomCode", () => {
    expect(parseRoomCode(formatRoomCode(CODE))).toBe(CODE);
  });
});

describe("parseRoomCode", () => {
  it.each([
    ["lower case", "abcd-efgh"],
    ["no dashes", "ABCDEFGH"],
    ["spaces and a line break", "  ABCD EFGH\n"],
  ])("ignores %s", (_, input) => {
    expect(parseRoomCode(input)).toBe(CODE);
  });

  it("accepts the 16 characters of version 5.0.0", () => {
    expect(parseRoomCode("abcd-efgh-jkmn-pqrs")).toBe(LONG_CODE);
  });

  it("reads I and L as 1, and O as 0", () => {
    expect(parseRoomCode("ILOi-loAA")).toBe("110110AA");
  });

  it.each([
    ["empty", ""],
    ["too short", "ABCD-EFG"],
    ["between the two lengths", "ABCD-EFGH-JKMN"],
    ["too long", "ABCD-EFGH-JKMN-PQRST"],
    ["a letter outside the alphabet", "ABCD-EFGU"],
    ["another character", "ABCD-EFG!"],
    ["a control character", "ABCD-EFG\u001b"],
  ])("refuses a code that is %s", (_, input) => {
    expect(parseRoomCode(input)).toBeNull();
  });
});
