import type { Room } from "@/features/Online/session/types";
import type { OpenTransport } from "@/services/network/transport";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { judgeMoves } from "@/features/Game/engine";
import { useActiveRoomStore } from "@/features/Online/session/activeRoom";
import { createRoom, type GuestOptions } from "@/features/Online/session/createRoom";
import { DEFAULT_BROKER_URL } from "@/services/network/brokerUrl";
import { useBrokerStore } from "@/services/network/useBrokerStore";

import { createMemoryNetwork } from "../helpers/memoryNetwork";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// The app on one side, a room without a screen on the other.

const transport = vi.hoisted(() => ({
  open: null as OpenTransport | null,
  brokers: [] as string[],
}));

vi.mock("@/services/network/mqttTransport", () => ({
  createMqttTransport: (url: string): OpenTransport => (options) => {
    transport.brokers.push(url);
    if (transport.open === null) throw new Error("No network");
    return transport.open(options);
  },
}));

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

let app: RenderedApp;
let network: ReturnType<typeof createMemoryNetwork>;
let line: ReturnType<ReturnType<typeof createMemoryNetwork>["connect"]>;
let friend: Room | null;

beforeEach(() => {
  network = createMemoryNetwork();
  line = network.connect();
  transport.open = line.openTransport;
  transport.brokers = [];
  friend = null;
});

afterEach(async () => {
  app.unmount();
  void friend?.close();
  await vi.waitFor(() => expect(useActiveRoomStore.getState().active).toBeNull());
  useBrokerStore.setState({ url: DEFAULT_BROKER_URL });
});

const getCode = () => {
  const active = useActiveRoomStore.getState().active;
  if (active === null) throw new Error("No room is open");
  return active.code;
};

const joinAsFriend = (options: Partial<GuestOptions> = {}) => {
  friend = createRoom({
    role: "guest",
    code: getCode(),
    appVersion: "5.0.0",
    judge: judgeMoves,
    canShowBoard: () => true,
    openTransport: network.connect().openTransport,
    ...options,
  });
  return friend;
};

const CODE = "ABCDEFGHJKMNPQRS";

const hostAsFriend = () => {
  friend = createRoom({
    role: "host",
    code: CODE,
    variant: "gomoku-15x15",
    hostSymbol: "O",
    judge: judgeMoves,
    openTransport: network.connect().openTransport,
  });
  return friend;
};

describe("creating a room", () => {
  it("asks for the board and who starts, then shows the invitation", async () => {
    app = renderApp("/game-type");
    await app.press(KEYS.up, KEYS.enter);
    await app.showing("🌐 Online / Private Room");
    await app.press(KEYS.enter);
    await app.showing("🌐 Online / Board");
    await app.press(KEYS.down, KEYS.enter);
    await app.showing("🌐 Online / 5×5 / Who Starts");
    expect(app.frame()).toContain("Your opponent plays O");
    await app.press(KEYS.down, KEYS.enter);
    await app.showing("🌐 Online / 5×5 / Room");
    await app.showing("Waiting for the opponent…");
    expect(app.frame()).toMatch(/npx t3core-cli --join (\w{4}-){3}\w{4}/);

    const guest = joinAsFriend();
    await app.showing("You play X");
    expect(guest.getSnapshot().room).toMatchObject({
      phase: "playing",
      game: { variant: "four-in-row-5x5", localSymbol: "O" },
    });
  });

  it("rings the bell once when the opponent joins", async () => {
    app = renderApp("/room", { sound: true });
    await app.showing("Waiting for the opponent…");
    const before = app.bells();
    joinAsFriend();
    await app.showing("You play O");
    line.disconnect();
    await app.showing("Connection lost. Reconnecting…");
    line.reconnect();
    await app.showing("You play O");
    expect(app.bells()).toBe(before + 1);
  });

  it("stays silent with sound off", async () => {
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    joinAsFriend();
    await app.showing("You play O");
    expect(app.bells()).toBe(0);
  });

  it("tells why a player could not join and keeps waiting", async () => {
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    joinAsFriend({ canShowBoard: () => false });
    await app.showing("their terminal is too narrow");
    expect(app.frame()).toContain("Waiting for the opponent…");
  });

  it("copies the invitation without the broker's login", async () => {
    useBrokerStore.setState({ url: "wss://me:secret@broker.example/mqtt" });
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    expect(app.frame()).toContain("Your broker needs a login");
    const write = vi.mocked(process.stdout.write);
    write.mockClear();
    await app.press("c");
    await app.showing("Copy requested.");
    const sequence = write.mock.calls.map(([chunk]) => String(chunk)).join("");
    const encoded = sequence.split("\u001b]52;c;")[1]?.split("\u0007")[0] ?? "";
    const code = getCode().match(/.{4}/g)?.join("-");
    expect(Buffer.from(encoded, "base64").toString()).toBe(
      `npx t3core-cli --join ${code} --broker wss://broker.example/mqtt`,
    );
    expect(app.frame()).not.toContain("secret");
    expect(transport.brokers).toEqual(["wss://me:secret@broker.example/mqtt"]);
  });
});

describe("joining a room", () => {
  it("joins with a typed code, in which q is a letter", async () => {
    hostAsFriend();
    app = renderApp("/join-room");
    await app.showing("Room code:");
    await app.press(..."abcd-efgh-jkmn-pqrs");
    await app.showing("ABCD-EFGH-JKMN-PQRS");
    await app.press(KEYS.enter);
    await app.showing("You play X");
  });

  it("explains a wrong code and stays on the screen", async () => {
    app = renderApp("/join-room");
    await app.press("abc", KEYS.enter);
    await app.showing("it has 16 characters");
    await app.press("d");
    await vi.waitFor(() => expect(app.frame()).not.toContain("16 characters"));
    await app.press(KEYS.escape);
    await app.showing("Create a room");
  });

  it("says when the terminal cannot show the host's board", async () => {
    hostAsFriend();
    app = renderApp("/join-room", { columns: 60 });
    await app.press(CODE, KEYS.enter);
    await app.showing("Your terminal is too narrow");
    expect(line.isClosed()).toBe(true);
  });
});

describe("leaving", () => {
  it.each([
    ["Esc", KEYS.escape],
    ["q", "q"],
  ])("with %s closes the room and tells the opponent", async (_, key) => {
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    const guest = joinAsFriend();
    await app.showing("You play O");
    // A running game asks first; answering ends it and stays in the room.
    await app.press(key);
    await app.showing("Give up this game?");
    await app.press("y");
    await app.showing("you gave up");
    expect(line.isClosed()).toBe(false);
    await app.press(key);
    await app.showing("Who Starts");
    await vi.waitFor(() => {
      expect(line.isClosed()).toBe(true);
      expect(guest.getSnapshot().room).toMatchObject({
        game: { opponent: "left" },
      });
    });
  });

  it("by quitting the app closes the room too", async () => {
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    app.unmount();
    await vi.waitFor(() => expect(line.isClosed()).toBe(true));
  });

  it("and creating a room again gives another code", async () => {
    app = renderApp("/room");
    await app.showing("Waiting for the opponent…");
    const first = getCode();
    await app.press(KEYS.escape);
    await app.showing("Who Starts");
    await vi.waitFor(() => expect(line.isClosed()).toBe(true));
    transport.open = network.connect().openTransport;
    await app.press(KEYS.enter);
    await app.showing("Waiting for the opponent…");
    expect(getCode()).not.toBe(first);
  });
});
