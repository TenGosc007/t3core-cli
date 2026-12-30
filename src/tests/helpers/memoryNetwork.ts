import type {
  ConnectionState,
  OpenTransport,
  TransportOptions,
} from "@/services/network/transport";

/** How badly the network treats messages; chances are from 0 to 1. */
export type NetworkFaults = {
  loss: number;
  repeat: number;
  /** Longest delay in ms; every copy gets its own, which reorders them. */
  maxDelay: number;
};

const PERFECT: NetworkFaults = { loss: 0, repeat: 0, maxDelay: 0 };

/** Repeatable random numbers in [0, 1) (mulberry32). */
export const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

type Client = {
  options: TransportOptions;
  state: ConnectionState;
  isClosed: boolean;
};

/**
 * A broker in memory. Messages travel through timers, so a test moves them
 * with fake ones. `faults` can be changed while it runs.
 */
export const createMemoryNetwork = (seed = 1) => {
  const random = createRandom(seed);
  const clients: Client[] = [];
  const sent: { topic: string; data: Uint8Array }[] = [];
  const network = { faults: PERFECT };

  const deliver = (topic: string, data: Uint8Array) => {
    for (const client of clients) {
      if (client.options.receiveTopic !== topic) continue;
      if (client.isClosed || client.state !== "online") continue;
      client.options.onMessage(data);
    }
  };

  const publish = (topic: string, data: Uint8Array) => {
    sent.push({ topic, data });
    const { loss, repeat, maxDelay } = network.faults;
    const copies = random() < loss ? 0 : random() < repeat ? 2 : 1;
    for (let copy = 0; copy < copies; copy += 1) {
      setTimeout(() => deliver(topic, data), Math.floor(random() * maxDelay));
    }
  };

  const changeState = (client: Client, state: ConnectionState) => {
    if (client.isClosed || client.state === state) return;
    client.state = state;
    client.options.onStateChange(state);
  };

  /** Opens a transport; the test controls its connection through `client`. */
  const connect = () => {
    let client: Client | null = null;
    const getClient = () => {
      if (client === null) throw new Error("The transport was not opened");
      return client;
    };
    const openTransport: OpenTransport = (options) => {
      const opened: Client = { options, state: "connecting", isClosed: false };
      client = opened;
      clients.push(opened);
      setTimeout(() => changeState(opened, "online"), 0);
      return {
        send: (data) => {
          if (!opened.isClosed && opened.state === "online") {
            publish(options.sendTopic, data);
          }
        },
        close: () => {
          opened.isClosed = true;
          return Promise.resolve();
        },
      };
    };
    return {
      openTransport,
      /** Breaks the connection; the broker then sends the will. */
      disconnect: () => {
        const { options } = getClient();
        changeState(getClient(), "offline");
        publish(options.sendTopic, options.will);
      },
      reconnect: () => changeState(getClient(), "online"),
      isClosed: () => getClient().isClosed,
    };
  };

  return {
    connect,
    publish,
    /** Every message handed to the broker, wills included. */
    sent,
    setFaults: (faults: Partial<NetworkFaults>) => {
      network.faults = { ...PERFECT, ...faults };
    },
  };
};
