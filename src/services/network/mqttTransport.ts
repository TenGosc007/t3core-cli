import type { ConnectionState, OpenTransport } from "./transport";
import type { IClientOptions, MqttClient } from "mqtt";

import { randomBytes } from "node:crypto";

// Delivered at least once; the receiver already copes with repeats.
const QOS = 1;
/** Seconds between signs of life; the broker sends the will after 1.5 times that. */
const KEEPALIVE_SECONDS = 15;
const CONNECT_TIMEOUT_MS = 10_000;
const RECONNECT_MS = 2000;
/** How long leaving may take, so a dead connection does not hold the player. */
const CLOSE_TIMEOUT_MS = 2000;

const getClientOptions = (
  brokerUrl: string,
  topic: string,
  will: Uint8Array,
): IClientOptions => ({
  // The build leaves out the ws package; see scripts/trim-mqtt.mjs. The option
  // replaces every other protocol too, so it is set only for WebSockets.
  forceNativeWebSocket: /^wss?:/.test(brokerUrl),
  // Random and unrelated to the room, because brokers log it.
  clientId: randomBytes(10).toString("hex"),
  clean: true,
  // 3.1.1, which every broker speaks.
  protocolVersion: 4,
  keepalive: KEEPALIVE_SECONDS,
  connectTimeout: CONNECT_TIMEOUT_MS,
  reconnectPeriod: RECONNECT_MS,
  // `connect` below subscribes, because we are online only once that worked.
  resubscribe: false,
  will: { topic, payload: Buffer.from(will), qos: QOS, retain: false },
});

/** Disconnects after the sent messages have arrived, or after the time limit. */
const closeClient = (client: MqttClient): Promise<void> =>
  new Promise((resolve) => {
    if (!client.connected) {
      client.end(true, () => resolve());
      return;
    }
    const timer = setTimeout(() => {
      // end() waits for the broker's answers, which a dead connection never
      // brings, and it cannot be forced once it has started.
      client.stream.destroy();
      resolve();
    }, CLOSE_TIMEOUT_MS);
    client.end(false, () => {
      clearTimeout(timer);
      resolve();
    });
  });

/** Transports through an MQTT broker; see `parseBrokerUrl` for the address. */
export const createMqttTransport =
  (brokerUrl: string): OpenTransport =>
  ({ sendTopic, receiveTopic, will, onMessage, onStateChange }) => {
    let state: ConnectionState = "connecting";
    let client: MqttClient | null = null;
    let closing: Promise<void> | null = null;

    const setState = (next: ConnectionState) => {
      if (closing !== null || state === next) return;
      state = next;
      onStateChange(next);
    };

    const start = async () => {
      // Loaded only for online games, so it does not slow down the start.
      const { default: mqtt } = await import("mqtt");
      if (closing !== null) return;
      const opened = mqtt.connect(brokerUrl, getClientOptions(brokerUrl, sendTopic, will));
      client = opened;
      opened.on("connect", () => {
        opened.subscribe(receiveTopic, { qos: QOS }, (error) => {
          if (!error && opened.connected) setState("online");
        });
      });
      opened.on("close", () => {
        if (state === "online") setState("offline");
      });
      opened.on("message", (_topic, payload) => {
        if (closing === null) onMessage(payload);
      });
      // The client retries by itself; without a listener an error would end
      // the process.
      opened.on("error", () => {});
    };
    void start();

    return {
      send: (data) => {
        if (closing !== null || state !== "online") return;
        // A failed delivery needs no handling: the sender reports again.
        client?.publish(sendTopic, Buffer.from(data), { qos: QOS }, () => {});
      },
      close: () => {
        closing ??= client === null ? Promise.resolve() : closeClient(client);
        return closing;
      },
    };
  };
