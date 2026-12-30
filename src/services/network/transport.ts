/**
 * State of our own connection. A transport reconnects by itself, so
 * `offline` can become `online` again.
 */
export type ConnectionState = "connecting" | "online" | "offline";

export type TransportOptions = {
  /** Topic our messages go to. */
  sendTopic: string;
  /** Topic to receive messages from. */
  receiveTopic: string;
  /** Sent to `sendTopic` by the broker when our connection breaks. */
  will: Uint8Array;
  onMessage: (data: Uint8Array) => void;
  onStateChange: (state: ConnectionState) => void;
};

/**
 * A connection that carries bytes between two topics and does not read them.
 * Messages can be lost, repeated or reordered. It starts as `connecting` and
 * calls no handler before `openTransport` returns or after `close`.
 */
export type Transport = {
  /** Sends a message, or drops it while not online. */
  send: (data: Uint8Array) => void;
  /**
   * Delivers the messages already sent, within a time limit, and disconnects
   * without the will. The promise never rejects; repeated calls are safe.
   */
  close: () => Promise<void>;
};

export type OpenTransport = (options: TransportOptions) => Transport;
