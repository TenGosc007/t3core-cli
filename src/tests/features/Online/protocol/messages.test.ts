import type { RoomMessage } from "@/features/Online/protocol/messages";

import { describe, expect, it } from "vitest";

import { getVariantDescriptor } from "@/features/Game/engine";
import { CLI_VARIANTS } from "@/features/Game/engine/types";
import { sealEnvelope } from "@/features/Online/protocol/envelope";
import {
  decodeMessage,
  encodeMessage,
  MAX_MOVES,
  PROTOCOL_VERSION,
} from "@/features/Online/protocol/messages";
import { deriveRoomKeys } from "@/features/Online/protocol/roomKeys";

const keys = deriveRoomKeys("ABCDEFGHJKMNPQRS");
const otherKeys = deriveRoomKeys("ABCDEFGHJKMNPQRT");

/** The largest envelope a player accepts. */
const MAX_ENVELOPE_BYTES = 32 * 1024;
/** Cells of the largest board. */
const MAX_CELLS = Math.max(
  ...CLI_VARIANTS.map((variant) => {
    const { rows, columns } = getVariantDescriptor(variant);
    return rows * columns;
  }),
);

const from = "0123456789abcdef0123456789abcdef";
const to = "fedcba9876543210fedcba9876543210";
const header = { from, seq: 1 };
const state = {
  ...header,
  type: "state",
  gameId: 1,
  moves: [4, 0, 8],
  ending: null,
  rematch: false,
  left: false,
} as const;

const MESSAGES: RoomMessage[] = [
  { ...header, type: "hello", appVersion: "5.0.0-rc.1" },
  {
    ...header,
    type: "welcome",
    to,
    gameId: 1,
    variant: "ultimate-9x9",
    hostSymbol: "X",
  },
  { ...header, type: "full", to },
  { ...header, type: "decline", reason: "terminal-too-narrow" },
  { ...state, moves: [4, 0, 8] },
  { ...state, moves: [], ending: { reason: "resigned", player: "O" } },
  { ...header, type: "leave" },
  { ...header, type: "offline" },
  { ...header, type: "version" },
];

/** Encrypts any payload with the right keys, as a faulty opponent could. */
const seal = (payload: string, version = PROTOCOL_VERSION) =>
  sealEnvelope(keys, "host", { version, payload: Buffer.from(payload) });

const decodePayload = (payload: unknown) =>
  decodeMessage(keys, "host", seal(JSON.stringify(payload)));

const INVALID = { status: "invalid" };

describe("a message", () => {
  it.each(MESSAGES)("of type $type arrives unchanged", (message) => {
    const data = encodeMessage(keys, "guest", message);
    expect(decodeMessage(keys, "guest", data)).toEqual({ status: "ok", message });
  });

  it("does not show its content or the same bytes twice", () => {
    const message: RoomMessage = { ...header, type: "leave" };
    const data = encodeMessage(keys, "host", message);
    expect(data.includes("leave")).toBe(false);
    expect(data.includes(from)).toBe(false);
    expect(encodeMessage(keys, "host", message)).not.toEqual(data);
  });

  // Written by the first version of the protocol; it must stay readable.
  it("in the fixed format of protocol 1 can be read", () => {
    const data = Buffer.from(
      "AV+8zJb9UIsnHdneIXyQhxFmhbvOTQoaXc+Gm2p4a/C3LEe6aKOo7WjA9e4J1LC/wzW7XJ/DGMwAQIyMGQQj2+kP09Gj7R0MSNO1mbXqPbruzClzIhGedrEJIwBdHJY=",
      "base64",
    );
    expect(decodeMessage(keys, "host", data)).toEqual({
      status: "ok",
      message: { type: "leave", from, seq: 7 },
    });
  });
});

describe("decodeMessage refuses", () => {
  const data = encodeMessage(keys, "host", { ...header, type: "leave" });

  it("a message of another room", () => {
    expect(decodeMessage(otherKeys, "host", data)).toEqual(INVALID);
  });

  it("a player's own message sent back", () => {
    expect(decodeMessage(keys, "guest", data)).toEqual(INVALID);
  });

  it("a message with any byte changed, its version included", () => {
    for (let index = 0; index < data.length; index += 1) {
      const changed = Buffer.from(data);
      changed.writeUInt8(changed.readUInt8(index) ^ 1, index);
      expect(decodeMessage(keys, "host", changed)).toEqual(INVALID);
    }
  });

  it("a message cut at any length", () => {
    for (let length = 0; length < data.length; length += 1) {
      expect(decodeMessage(keys, "host", data.subarray(0, length))).toEqual(
        INVALID,
      );
    }
  });

  it("a message over the size limit", () => {
    const large = seal(" ".repeat(MAX_ENVELOPE_BYTES));
    expect(decodeMessage(keys, "host", large)).toEqual(INVALID);
  });

  it.each(["", "{", "null", "[]", '"leave"'])("the payload %j", (payload) => {
    expect(decodeMessage(keys, "host", seal(payload))).toEqual(INVALID);
  });

  it.each([
    ["an unknown type", { ...header, type: "chat", text: "hi" }],
    ["no sender", { type: "leave", seq: 1 }],
    ["a control sequence in the sender", { ...header, type: "leave", from: "\u001b[2J" }],
    ["a control sequence in the version", { ...header, type: "hello", appVersion: "5.0.0\u001b[2J" }],
    ["a line break after the version", { ...header, type: "hello", appVersion: "5.0.0\n" }],
    ["a sequence number of 0", { ...header, type: "leave", seq: 0 }],
    ["an unknown board", { ...MESSAGES[1], variant: "classic-4x4" }],
    ["a move outside every board", { ...state, moves: [MAX_CELLS] }],
    ["a negative move", { ...state, moves: [-1] }],
    ["a fractional move", { ...state, moves: [1.5] }],
    ["a move that is text", { ...state, moves: ["1"] }],
    ["too many moves", { ...state, moves: Array(MAX_MOVES + 1).fill(0) }],
    ["an unknown ending", { ...state, ending: { reason: "bored", player: "O" } }],
  ])("%s", (_, payload) => {
    expect(decodePayload(payload)).toEqual(INVALID);
  });
});

describe("protocol versions", () => {
  it("reports another version of an opponent who has the code", () => {
    const version = PROTOCOL_VERSION + 1;
    expect(decodeMessage(keys, "host", seal("anything", version))).toEqual({
      status: "unsupported-version",
      version,
    });
  });

  it("ignores another version from someone without the code", () => {
    const forged = sealEnvelope(otherKeys, "host", {
      version: PROTOCOL_VERSION + 1,
      payload: Buffer.from("anything"),
    });
    expect(decodeMessage(keys, "host", forged)).toEqual(INVALID);
  });
});

describe("limits", () => {
  it("fit the largest board", () => {
    const moves = [MAX_CELLS - 1];
    expect(decodePayload({ ...state, moves })).toMatchObject({ status: "ok" });
  });

  it("let the longest game through", () => {
    const message: RoomMessage = {
      ...state,
      moves: Array<number>(MAX_MOVES).fill(MAX_CELLS - 1),
    };
    const data = encodeMessage(keys, "host", message);
    expect(data.length).toBeLessThan(MAX_ENVELOPE_BYTES);
    expect(decodeMessage(keys, "host", data)).toEqual({ status: "ok", message });
  });

  it("stop a message that the opponent would refuse", () => {
    const moves = Array<number>(MAX_MOVES + 1).fill(0);
    expect(() => encodeMessage(keys, "host", { ...state, moves })).toThrow();
  });
});
