import type { ConnectionState, Transport } from "@/services/network/transport";

import { createServer } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { generateRoomCode } from "@/features/Online/protocol/roomCode";
import { createRoom } from "@/features/Online/session/createRoom";
import { createMqttTransport } from "@/services/network/mqttTransport";

import { judgeMoves } from "../../helpers/judgeMoves";
import { startTestBroker } from "../../helpers/testBroker";

// These tests use real connections and time. No test may use a public broker.

let broker: Awaited<ReturnType<typeof startTestBroker>>;
let transports: Transport[];

beforeEach(async () => {
  broker = await startTestBroker();
  transports = [];
});

afterEach(async () => {
  await Promise.all(transports.map((transport) => transport.close()));
  await broker.stop();
});

const open = (from: string, to: string, url = broker.url) => {
  const messages: string[] = [];
  const states: ConnectionState[] = [];
  const transport = createMqttTransport(url)({
    sendTopic: `test/${from}`,
    receiveTopic: `test/${to}`,
    will: Buffer.from(`${from} lost`),
    onMessage: (data) => messages.push(Buffer.from(data).toString()),
    onStateChange: (state) => states.push(state),
  });
  transports.push(transport);
  return { transport, messages, states };
};

const openPair = async () => {
  const pair = [open("a", "b"), open("b", "a")] as const;
  await vi.waitFor(() => {
    for (const { states } of pair) expect(states).toEqual(["online"]);
  });
  return pair;
};

const TIMEOUT = { timeout: 8000 };

describe("createMqttTransport", () => {
  it("carries bytes unchanged in both directions, not back to the sender", async () => {
    const [a, b] = await openPair();
    a.transport.send(Buffer.from("ping"));
    b.transport.send(Buffer.from("pong"));
    await vi.waitFor(() => {
      expect(b.messages).toEqual(["ping"]);
      expect(a.messages).toEqual(["pong"]);
    });
  });

  it("delivers a last message before it closes, and no will", async () => {
    const [a, b] = await openPair();
    a.transport.send(Buffer.from("bye"));
    await a.transport.close();
    a.transport.send(Buffer.from("too late"));
    await vi.waitFor(() => expect(broker.sockets.size).toBe(1));
    expect(b.messages).toEqual(["bye"]);
    expect(a.states).toEqual(["online"]);
  });

  it("lets the broker send the will when the connection breaks", async () => {
    const [, b] = await openPair();
    const a = open("a", "nobody");
    await vi.waitFor(() => expect(a.states).toEqual(["online"]));
    // The newest socket belongs to the transport opened last.
    [...broker.sockets].at(-1)?.destroy();
    await vi.waitFor(() => expect(b.messages).toEqual(["a lost"]));
    expect(a.states).toEqual(["online", "offline"]);
  });

  it("reconnects and receives again", { timeout: 10_000 }, async () => {
    const [a, b] = await openPair();
    await broker.interrupt();
    await vi.waitFor(() => expect(a.states.at(-1)).toBe("offline"));
    a.transport.send(Buffer.from("dropped"));
    await broker.resume();
    await vi.waitFor(() => {
      expect(a.states).toEqual(["online", "offline", "online"]);
      expect(b.states).toEqual(["online", "offline", "online"]);
    }, TIMEOUT);
    a.transport.send(Buffer.from("again"));
    await vi.waitFor(() => expect(b.messages).toContain("again"));
    expect(b.messages).not.toContain("dropped");
  });

  it("keeps trying while nothing answers, and closes at once", async () => {
    await broker.interrupt();
    const a = open("a", "b");
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(a.states).toEqual([]);
    const start = performance.now();
    await a.transport.close();
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("closes before the library has loaded", async () => {
    const a = open("a", "b");
    await a.transport.close();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(broker.sockets.size).toBe(0);
    expect(a.states).toEqual([]);
  });

  it("does not wait forever for a broker that went silent", async () => {
    // Accepts the connection and the subscription, then confirms nothing.
    const silent = createServer((socket) => {
      socket.on("error", () => {});
      socket.on("data", (data: Buffer) => {
        const type = data.readUInt8(0) >> 4;
        if (type === 1) socket.write(Buffer.from([0x20, 2, 0, 0]));
        if (type === 8) {
          const id = data.subarray(2, 4);
          socket.write(Buffer.concat([Buffer.from([0x90, 3]), id, Buffer.from([1])]));
        }
      });
    });
    await new Promise<void>((resolve) => {
      silent.listen(0, "127.0.0.1", resolve);
    });
    const address = silent.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const a = open("a", "b", `mqtt://127.0.0.1:${address.port}`);
    await vi.waitFor(() => expect(a.states).toEqual(["online"]));
    a.transport.send(Buffer.from("bye"));
    const start = performance.now();
    await a.transport.close();
    expect(performance.now() - start).toBeLessThan(3000);
    // Resolves only once the connection is really gone.
    await new Promise<void>((resolve) => silent.close(() => resolve()));
  });
});

describe("a room over MQTT", () => {
  it("plays a game and leaves", { timeout: 15_000 }, async () => {
    const code = generateRoomCode();
    const topics: string[] = [];
    broker.aedes.on("publish", ({ topic }) => topics.push(topic));
    const common = {
      code,
      judge: judgeMoves,
      openTransport: createMqttTransport(broker.url),
    };
    const host = createRoom({
      ...common,
      role: "host",
      variant: "classic-3x3",
      hostSymbol: "O",
    });
    const guest = createRoom({
      ...common,
      role: "guest",
      appVersion: "5.0.0",
      canShowBoard: () => true,
    });
    const getMoves = (room: typeof host) => {
      const state = room.getSnapshot().room;
      return state.phase === "playing" ? state.game.moves : null;
    };
    await vi.waitFor(() => {
      expect(getMoves(host)).toEqual([]);
      expect(getMoves(guest)).toEqual([]);
    }, TIMEOUT);

    const moves = [0, 3, 1, 4, 2];
    for (const [index, cell] of moves.entries()) {
      const [mover, other] = index % 2 === 0 ? [host, guest] : [guest, host];
      expect(mover.playMove(cell)).toBe("played");
      await vi.waitFor(() => {
        expect(getMoves(other)).toEqual(moves.slice(0, index + 1));
      });
    }
    await guest.close();
    await vi.waitFor(() => {
      expect(host.getSnapshot().room).toMatchObject({
        game: { opponent: "left", isOver: true, ending: null },
      });
    });
    await host.close();
    expect(topics.some((topic) => topic.includes(code))).toBe(false);
  });
});
