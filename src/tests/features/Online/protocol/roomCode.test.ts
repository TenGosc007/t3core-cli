import { describe, expect, it } from "vitest";

import {
  formatRoomCode,
  generateRoomCode,
  parseRoomCode,
} from "@/features/Online/protocol/roomCode";

const CODE = "ABCDEFGHJKMNPQRS";

describe("generateRoomCode", () => {
  it("returns codes that parse back to themselves and do not repeat", () => {
    const codes = Array.from({ length: 500 }, generateRoomCode);
    for (const code of codes) expect(parseRoomCode(code)).toBe(code);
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
    expect(formatRoomCode(CODE)).toBe("ABCD-EFGH-JKMN-PQRS");
  });

  it("is undone by parseRoomCode", () => {
    expect(parseRoomCode(formatRoomCode(CODE))).toBe(CODE);
  });
});

describe("parseRoomCode", () => {
  it.each([
    ["lower case", "abcd-efgh-jkmn-pqrs"],
    ["no dashes", "ABCDEFGHJKMNPQRS"],
    ["spaces and a line break", "  ABCD EFGH JKMN PQRS\n"],
  ])("ignores %s", (_, input) => {
    expect(parseRoomCode(input)).toBe(CODE);
  });

  it("reads I and L as 1, and O as 0", () => {
    expect(parseRoomCode("ILOi-loAA-AAAA-AAAA")).toBe("110110AAAAAAAAAA");
  });

  it.each([
    ["empty", ""],
    ["too short", "ABCD-EFGH-JKMN-PQR"],
    ["too long", "ABCD-EFGH-JKMN-PQRST"],
    ["a letter outside the alphabet", "ABCD-EFGH-JKMN-PQRU"],
    ["another character", "ABCD-EFGH-JKMN-PQR!"],
    ["a control character", "ABCD-EFGH-JKMN-PQR\u001b"],
  ])("refuses a code that is %s", (_, input) => {
    expect(parseRoomCode(input)).toBeNull();
  });
});
