import type { RoomMessage } from "../protocol/messages";
import type { RoomRole } from "../protocol/roomKeys";
import type {
  ConnectionState,
  OpenTransport,
} from "@/services/network/transport";

import { randomBytes } from "node:crypto";

import { decodeMessage, encodeMessage } from "../protocol/messages";
import { deriveRoomKeys } from "../protocol/roomKeys";

type WithoutHeader<Message> = Message extends RoomMessage
  ? Omit<Message, "from" | "seq">
  : never;

/** A message before the channel adds its sender and number. */
export type OutgoingMessage = WithoutHeader<RoomMessage>;

type ChannelOptions = {
  code: string;
  role: RoomRole;
  openTransport: OpenTransport;
  onMessage: (message: RoomMessage) => void;
  /** Somebody with the code speaks another protocol version. */
  onOtherVersion: (version: number) => void;
  onStateChange: (state: ConnectionState) => void;
};

export type Channel = {
  /** Our random ID in this room. */
  readonly playerId: string;
  send: (message: OutgoingMessage) => void;
  close: () => Promise<void>;
};

const OPPONENT_ROLE = { host: "guest", guest: "host" } as const;
const TOPIC_PREFIX = "t3core-cli";

/** Encrypted messages between the two roles of a room, over any transport. */
export const openChannel = ({
  code,
  role,
  openTransport,
  onMessage,
  onOtherVersion,
  onStateChange,
}: ChannelOptions): Channel => {
  const keys = deriveRoomKeys(code);
  const opponentRole = OPPONENT_ROLE[role];
  const playerId = randomBytes(16).toString("hex");
  let seq = 0;

  const encode = (message: OutgoingMessage) => {
    seq += 1;
    return encodeMessage(keys, role, { ...message, from: playerId, seq });
  };
  const getTopic = (sender: RoomRole) =>
    `${TOPIC_PREFIX}/${keys.topicId}/${sender}`;

  const transport = openTransport({
    sendTopic: getTopic(role),
    receiveTopic: getTopic(opponentRole),
    will: encode({ type: "offline" }),
    onMessage: (data) => {
      const result = decodeMessage(keys, opponentRole, data);
      if (result.status === "ok") onMessage(result.message);
      if (result.status === "unsupported-version") {
        onOtherVersion(result.version);
      }
    },
    onStateChange,
  });

  return {
    playerId,
    send: (message) => transport.send(encode(message)),
    close: () => transport.close(),
  };
};
