import type { RoomKeys, RoomRole } from "./roomKeys";

import { CLI_VARIANTS, PLAYER_SYMBOLS } from "@/features/Game/engine/types";
import * as z from "@/utils/zod";

import { openEnvelope, sealEnvelope } from "./envelope";

/**
 * Version of the messages below. Raise it for every change that an older
 * version would misread or refuse, including a new board in `CLI_VARIANTS`.
 */
export const PROTOCOL_VERSION = 1;

/** Cells of the largest board, 15×15; a test compares it with the boards. */
export const MAX_CELLS = 225;

/**
 * Longest game a message can carry. On the vanishing boards a game can have
 * more moves than the board has cells, so the board does not limit it.
 */
export const MAX_MOVES = 4096;

const MAX_COUNTER = 1_000_000_000;

// The only texts a message carries are this ID and version and fixed names,
// so nothing the opponent sends can put control sequences in the terminal.
const playerIdSchema = z.string().check(z.regex(/^[0-9a-f]{32}$/));
const appVersionSchema = z
  .string()
  .check(z.regex(/^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9A-Za-z.-]{1,32})?$/));
const counterSchema = z.int().check(z.gte(1), z.lte(MAX_COUNTER));
const symbolSchema = z.enum(PLAYER_SYMBOLS);

const header = {
  /** The sender's random ID for this run. */
  from: playerIdSchema,
  /** Grows with every message of the sender, so an old one can be told apart. */
  seq: counterSchema,
};
/** Number of the game in the room, from 1; a rematch is the next one. */
const gameId = counterSchema;

const messageSchema = z.discriminatedUnion("type", [
  /** The guest asks to join. */
  z.object({ ...header, type: z.literal("hello"), appVersion: appVersionSchema }),
  /** The host accepts the guest `to` and describes the game. */
  z.object({
    ...header,
    type: z.literal("welcome"),
    to: playerIdSchema,
    gameId,
    variant: z.enum(CLI_VARIANTS),
    hostSymbol: symbolSchema,
  }),
  /** The host already has a guest, so `to` cannot join. */
  z.object({ ...header, type: z.literal("full"), to: playerIdSchema }),
  /** The guest cannot play the game it was offered. */
  z.object({
    ...header,
    type: z.literal("decline"),
    reason: z.literal("terminal-too-narrow"),
  }),
  /**
   * The whole game as the sender knows it, sent after every change and again
   * every few seconds. A lost, repeated or late message needs no repair: the
   * next one replaces it. The guest's first one accepts the offered game.
   */
  z.object({
    ...header,
    type: z.literal("state"),
    gameId,
    /** Zero-based cells, oldest first; O starts and the players alternate. */
    moves: z
      .array(z.int().check(z.gte(0), z.lt(MAX_CELLS)))
      .check(z.maxLength(MAX_MOVES)),
    /** How the game ended without a last move, and the player who lost by it. */
    ending: z.nullable(
      z.object({
        reason: z.enum(["resigned", "absent"]),
        player: symbolSchema,
      }),
    ),
    /** The game is over and the sender wants the next one. */
    rematch: z.boolean(),
    /** The sender leaves; no other message follows. */
    left: z.boolean(),
  }),
  /** The player left before a game started. */
  z.object({ ...header, type: z.literal("leave") }),
  /**
   * Sent by the broker when the sender's connection breaks. It is only a
   * hint: the player may be back already.
   */
  z.object({ ...header, type: z.literal("offline") }),
  /**
   * The host's answer to another protocol version. Its envelope tells the
   * guest which version the host speaks.
   */
  z.object({ ...header, type: z.literal("version") }),
]);

export type RoomMessage = z.infer<typeof messageSchema>;

export type DecodeResult =
  | { readonly status: "ok"; readonly message: RoomMessage }
  /** The opponent has the room code but speaks another protocol version. */
  | { readonly status: "unsupported-version"; readonly version: number }
  /** Not a message of this room and sender; ignore it. */
  | { readonly status: "invalid" };

const INVALID: DecodeResult = { status: "invalid" };

const parseJson = (payload: Buffer): unknown => {
  try {
    return JSON.parse(payload.toString("utf8"));
  } catch {
    return undefined;
  }
};

/**
 * Encrypts a message from `sender`.
 * @throws When the message breaks the schema, such as a game over `MAX_MOVES`.
 */
export const encodeMessage = (
  keys: RoomKeys,
  sender: RoomRole,
  message: RoomMessage,
): Buffer =>
  sealEnvelope(keys, sender, {
    version: PROTOCOL_VERSION,
    payload: Buffer.from(JSON.stringify(messageSchema.parse(message))),
  });

/**
 * Decrypts and validates a message that `sender` should have sent. Anyone can
 * publish to a public broker, so it never throws on what it receives. It does
 * not check whether the moves are legal; the game engine does.
 */
export const decodeMessage = (
  keys: RoomKeys,
  sender: RoomRole,
  data: Uint8Array,
): DecodeResult => {
  const opened = openEnvelope(keys, sender, data);
  if (opened === null) return INVALID;
  if (opened.version !== PROTOCOL_VERSION) {
    return { status: "unsupported-version", version: opened.version };
  }
  const parsed = messageSchema.safeParse(parseJson(opened.payload));
  return parsed.success ? { status: "ok", message: parsed.data } : INVALID;
};
