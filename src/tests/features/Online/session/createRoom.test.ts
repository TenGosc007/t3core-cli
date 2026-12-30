import type { CliVariant } from "@/features/Game/engine/types";
import type { OutgoingMessage } from "@/features/Online/session/channel";
import type { Room, RoomGame } from "@/features/Online/session/types";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getVariantDescriptor } from "@/features/Game/engine";
import { CLI_VARIANTS } from "@/features/Game/engine/types";
import { sealEnvelope } from "@/features/Online/protocol/envelope";
import { encodeMessage, PROTOCOL_VERSION } from "@/features/Online/protocol/messages";
import { deriveRoomKeys } from "@/features/Online/protocol/roomKeys";
import {
  createRoom,
  type GuestOptions,
} from "@/features/Online/session/createRoom";
import { AWAY_SECONDS } from "@/features/Online/session/match";

import { judgeMoves } from "../../../helpers/judgeMoves";
import { createMemoryNetwork, createRandom } from "../../../helpers/memoryNetwork";

const CODE = "ABCDEFGHJKMNPQRS";
/** Times players notice; the room does not export them. */
const REPORT_SECONDS = 5;
const NO_ANSWER_SECONDS = 15;
const ABSENT_SECONDS = 60;
const X_WINS = [1, 0, 2, 3, 4, 6];

let network: ReturnType<typeof createMemoryNetwork>;
let rooms: Room[];

beforeEach(() => {
  vi.useFakeTimers();
  network = createMemoryNetwork();
  rooms = [];
});

afterEach(() => {
  for (const room of rooms) void room.close();
  // Every room has stopped its timer; what is left are messages under way.
  vi.runAllTimers();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});

const wait = (seconds: number) => vi.advanceTimersByTime(seconds * 1000);
/** Lets messages arrive, without any second passing. */
const settle = () => vi.advanceTimersByTime(5);

const openHost = (variant: CliVariant = "classic-3x3") => {
  const line = network.connect();
  const room = createRoom({
    role: "host",
    code: CODE,
    variant,
    hostSymbol: "O",
    judge: judgeMoves,
    openTransport: line.openTransport,
  });
  rooms.push(room);
  return { room, line };
};

const openGuest = (options: Partial<GuestOptions> = {}) => {
  const line = network.connect();
  const room = createRoom({
    role: "guest",
    code: CODE,
    appVersion: "5.0.0",
    canShowBoard: () => true,
    judge: judgeMoves,
    openTransport: line.openTransport,
    ...options,
  });
  rooms.push(room);
  return { room, line };
};

const openBoth = (variant?: CliVariant) => {
  const host = openHost(variant);
  settle();
  const guest = openGuest();
  settle();
  return { host, guest };
};

const stateOf = (room: Room) => room.getSnapshot().room;

const gameOf = (room: Room): RoomGame => {
  const state = stateOf(room);
  if (!("game" in state) || state.game === null) {
    throw new Error(`No game: ${JSON.stringify(state)}`);
  }
  return state.game;
};

const play = (host: Room, guest: Room, moves: readonly number[]) => {
  for (const [index, cell] of moves.entries()) {
    const isHostTurn = (index % 2 === 0) === (gameOf(host).localSymbol === "O");
    expect((isHostTurn ? host : guest).playMove(cell)).toBe("played");
    settle();
  }
};

describe("joining", () => {
  it("starts the game the host chose", () => {
    const { room } = openHost("ultimate-9x9");
    expect(stateOf(room)).toEqual({ phase: "waiting", notice: null });
    settle();
    const guest = openGuest();
    settle();

    expect(gameOf(room)).toMatchObject({
      gameId: 1,
      variant: "ultimate-9x9",
      localSymbol: "O",
      moves: [],
    });
    expect(gameOf(guest.room)).toMatchObject({
      variant: "ultimate-9x9",
      localSymbol: "X",
    });
  });

  it("finds a host that opens the room later", () => {
    const guest = openGuest();
    wait(4);
    const host = openHost();
    wait(4);
    expect(stateOf(host.room).phase).toBe("playing");
    expect(stateOf(guest.room).phase).toBe("playing");
  });

  it("says when nobody answers, and keeps trying", () => {
    const guest = openGuest();
    wait(NO_ANSWER_SECONDS - 1);
    expect(stateOf(guest.room)).toEqual({ phase: "joining", noAnswer: false });
    wait(2);
    expect(stateOf(guest.room)).toEqual({ phase: "joining", noAnswer: true });
    openHost();
    wait(4);
    expect(stateOf(guest.room).phase).toBe("playing");
  });

  it("refuses a third player and keeps the game", () => {
    const { host, guest } = openBoth();
    const third = openGuest();
    settle();
    expect(stateOf(third.room)).toMatchObject({ reason: "room-full", game: null });
    expect(third.line.isClosed()).toBe(true);
    play(host.room, guest.room, X_WINS);
  });

  it("lets another guest in after one that cannot show the board", () => {
    const { room } = openHost("gomoku-15x15");
    settle();
    const narrow = openGuest({ canShowBoard: () => false });
    settle();
    expect(stateOf(narrow.room)).toMatchObject({ reason: "cannot-show-board" });
    expect(stateOf(room)).toEqual({
      phase: "waiting",
      notice: "guest-cannot-show-board",
    });
    openGuest();
    settle();
    expect(stateOf(room).phase).toBe("playing");
  });

  it("ignores a late copy of a hello from a guest that declined", () => {
    const { room } = openHost();
    settle();
    openGuest({ canShowBoard: () => false });
    settle();
    const hello = network.sent.find(({ topic }) => topic.endsWith("/guest"));
    if (!hello) throw new Error("The guest sent nothing");
    network.publish(hello.topic, hello.data);
    settle();
    const next = openGuest();
    settle();
    expect(stateOf(next.room).phase).toBe("playing");
    expect(stateOf(room).phase).toBe("playing");
  });

  it("gives up on a guest that vanished before the game started", () => {
    const { room } = openHost();
    settle();
    const lost = openGuest();
    // The connection opens and the hello leaves; then the guest is gone.
    vi.advanceTimersToNextTimer();
    lost.line.disconnect();
    wait(AWAY_SECONDS + 1);
    openGuest();
    settle();
    expect(stateOf(room).phase).toBe("playing");
  });

  it("tells the guest when the host leaves first", () => {
    const { room } = openHost();
    const guest = openGuest();
    void room.close();
    settle();
    // The host was gone before it could answer.
    expect(stateOf(guest.room).phase).toBe("joining");

    const second = openHost();
    settle();
    void second.room.close();
    settle();
    expect(stateOf(guest.room)).toMatchObject({ reason: "host-left" });
  });
});

describe("another protocol version", () => {
  const keys = deriveRoomKeys(CODE);
  const send = (sender: "host" | "guest", version: number) =>
    network.publish(
      `t3core-cli/${keys.topicId}/${sender}`,
      sealEnvelope(keys, sender, { version, payload: Buffer.from("?") }),
    );

  it.each([
    [PROTOCOL_VERSION + 1, "host-must-update"],
    [PROTOCOL_VERSION - 1, "guest-must-update"],
  ])("%i of a guest leaves the host waiting", (version, notice) => {
    const { room } = openHost();
    settle();
    send("guest", version);
    settle();
    expect(stateOf(room)).toEqual({ phase: "waiting", notice });
    // The answer carries the host's version.
    expect(network.sent.at(-1)?.data[0]).toBe(PROTOCOL_VERSION);
    expect(network.sent.at(-1)?.topic).toMatch(/\/host$/);
  });

  it.each([
    [PROTOCOL_VERSION + 1, "guest-must-update"],
    [PROTOCOL_VERSION - 1, "host-must-update"],
  ])("%i of the host ends joining", (version, reason) => {
    const { room } = openGuest();
    settle();
    send("host", version);
    settle();
    expect(stateOf(room)).toMatchObject({ phase: "closed", reason });
  });

  it("does not disturb a running game", () => {
    const { host, guest } = openBoth();
    send("guest", PROTOCOL_VERSION + 1);
    send("host", PROTOCOL_VERSION + 1);
    settle();
    play(host.room, guest.room, X_WINS);
  });
});

describe("playing", () => {
  it("shows every move to both players until the board decides", () => {
    const { host, guest } = openBoth();
    play(host.room, guest.room, X_WINS);
    for (const { room } of [host, guest]) {
      expect(gameOf(room)).toMatchObject({
        moves: X_WINS,
        isOver: true,
        ending: null,
      });
    }
  });

  it("refuses moves that cannot be played", () => {
    const waiting = openHost();
    expect(waiting.room.playMove(0)).toBe("no-game");
    settle();
    const guest = openGuest();
    settle();
    const host = waiting;
    expect(guest.room.playMove(0)).toBe("opponent-turn");
    expect(host.room.playMove(99)).toBe("illegal");
    expect(host.room.playMove(4)).toBe("played");
    settle();
    expect(guest.room.playMove(4)).toBe("illegal");
    guest.line.disconnect();
    expect(guest.room.playMove(0)).toBe("not-connected");
    guest.line.reconnect();
    guest.room.resign();
    expect(guest.room.playMove(0)).toBe("game-over");
  });

  it("repairs a lost move with the next regular report", () => {
    const { host, guest } = openBoth();
    network.setFaults({ loss: 1 });
    host.room.playMove(4);
    settle();
    expect(gameOf(guest.room).moves).toEqual([]);
    network.setFaults({});
    wait(REPORT_SECONDS);
    expect(gameOf(guest.room).moves).toEqual([4]);
  });

  it("stops with a conflict instead of accepting an illegal move", () => {
    const { room, line } = openHost();
    settle();
    const keys = deriveRoomKeys(CODE);
    const from = "0123456789abcdef0123456789abcdef";
    let seq = 0;
    const send = (message: OutgoingMessage) => {
      seq += 1;
      network.publish(
        `t3core-cli/${keys.topicId}/guest`,
        encodeMessage(keys, "guest", { ...message, from, seq }),
      );
      settle();
    };
    const report = { type: "state", gameId: 1, ending: null, rematch: false, left: false } as const;
    send({ type: "hello", appVersion: "5.0.0" });
    send({ ...report, moves: [] });
    room.playMove(4);
    settle();
    send({ ...report, moves: [4, 4] });
    expect(stateOf(room)).toMatchObject({
      phase: "closed",
      reason: "conflict",
      game: { moves: [4] },
    });
    expect(line.isClosed()).toBe(true);
  });

  it("does not notify anyone about reports without news", () => {
    const { host, guest } = openBoth();
    const listener = vi.fn();
    host.room.subscribe(listener);
    guest.room.subscribe(listener);
    const before = host.room.getSnapshot();
    wait(REPORT_SECONDS * 6);
    expect(listener).not.toHaveBeenCalled();
    expect(host.room.getSnapshot()).toBe(before);
  });
});

describe("ending without a last move", () => {
  it("tells the opponent about a resignation", () => {
    const { host, guest } = openBoth();
    host.room.playMove(4);
    settle();
    guest.room.resign();
    settle();
    for (const { room } of [host, guest]) {
      expect(gameOf(room)).toMatchObject({
        isOver: true,
        ending: { reason: "resigned", player: "X" },
        opponent: "online",
      });
    }
  });

  it("counts leaving a running game as a resignation", async () => {
    const { host, guest } = openBoth();
    const closed = guest.room.close();
    settle();
    await closed;
    expect(guest.line.isClosed()).toBe(true);
    expect(gameOf(host.room)).toMatchObject({
      isOver: true,
      ending: { reason: "resigned", player: "X" },
      opponent: "left",
    });
    // Nobody is left to report to.
    const { length } = network.sent;
    wait(REPORT_SECONDS * 3);
    expect(network.sent).toHaveLength(length);
  });

  it("keeps the result when a player leaves after the game", () => {
    const { host, guest } = openBoth();
    play(host.room, guest.room, X_WINS);
    void guest.room.close();
    settle();
    expect(gameOf(host.room)).toMatchObject({ ending: null, opponent: "left" });
    host.room.offerRematch();
    expect(gameOf(host.room).rematch.local).toBe(false);
  });
});

describe("a lost connection", () => {
  it("shows the opponent as away and continues when they return", () => {
    const { host, guest } = openBoth();
    guest.line.disconnect();
    settle();
    expect(guest.room.getSnapshot().connection).toBe("offline");
    expect(gameOf(host.room).opponent).toBe("away");
    expect(host.room.playMove(4)).toBe("played");
    wait(30);
    guest.line.reconnect();
    wait(REPORT_SECONDS);
    expect(gameOf(host.room).opponent).toBe("online");
    expect(gameOf(guest.room).moves).toEqual([4]);
  });

  it("notices silence without a will", () => {
    const { host, guest } = openBoth();
    network.setFaults({ loss: 1 });
    guest.line.disconnect();
    wait(AWAY_SECONDS - 2);
    expect(gameOf(host.room).opponent).toBe("online");
    wait(3);
    expect(gameOf(host.room).opponent).toBe("away");
  });

  it("is not hidden by old messages that somebody repeats", () => {
    const { host, guest } = openBoth();
    const old = network.sent
      .filter(({ topic }) => topic.endsWith("/guest"))
      .at(-1);
    if (!old) throw new Error("The guest sent nothing");
    guest.line.disconnect();
    for (let second = 0; second <= AWAY_SECONDS; second += 1) {
      network.publish(old.topic, old.data);
      wait(1);
    }
    expect(gameOf(host.room).opponent).toBe("away");
  });

  it("allows a win by absence only after the full time", () => {
    const { host, guest } = openBoth();
    guest.line.disconnect();
    wait(ABSENT_SECONDS - 2);
    host.room.claimAbsence();
    expect(gameOf(host.room)).toMatchObject({
      isOver: false,
      canClaimAbsence: false,
    });
    wait(3);
    expect(gameOf(host.room).canClaimAbsence).toBe(true);
    host.room.claimAbsence();
    guest.line.reconnect();
    wait(REPORT_SECONDS);
    for (const { room } of [host, guest]) {
      expect(gameOf(room).ending).toEqual({ reason: "absent", player: "X" });
    }
  });

  it("gives an absent opponent the full time again after our own was lost", () => {
    const { host, guest } = openBoth();
    guest.line.disconnect();
    wait(ABSENT_SECONDS - 5);
    host.line.disconnect();
    host.line.reconnect();
    wait(ABSENT_SECONDS - 5);
    expect(gameOf(host.room).canClaimAbsence).toBe(false);
    wait(6);
    expect(gameOf(host.room).canClaimAbsence).toBe(true);
  });

  it("never blames the opponent for our own connection", () => {
    const { host } = openBoth();
    host.line.disconnect();
    wait(ABSENT_SECONDS * 2);
    host.line.reconnect();
    wait(1);
    expect(gameOf(host.room)).toMatchObject({
      opponent: "online",
      canClaimAbsence: false,
    });
  });
});

describe("a rematch", () => {
  it("starts with swapped symbols once both want it", () => {
    const { host, guest } = openBoth();
    guest.room.offerRematch();
    expect(gameOf(guest.room).rematch.local).toBe(false);
    play(host.room, guest.room, X_WINS);
    guest.room.offerRematch();
    settle();
    expect(gameOf(host.room)).toMatchObject({
      gameId: 1,
      rematch: { local: false, opponent: true },
    });
    host.room.offerRematch();
    settle();
    expect(gameOf(host.room)).toMatchObject({ gameId: 2, localSymbol: "X", moves: [] });
    expect(gameOf(guest.room)).toMatchObject({ gameId: 2, localSymbol: "O", moves: [] });
    play(host.room, guest.room, X_WINS);
  });

  it("starts once when both ask at the same time", () => {
    const { host, guest } = openBoth();
    play(host.room, guest.room, X_WINS);
    host.room.offerRematch();
    guest.room.offerRematch();
    wait(REPORT_SECONDS);
    expect(gameOf(host.room).gameId).toBe(2);
    expect(gameOf(guest.room).gameId).toBe(2);
  });
});

describe("closing", () => {
  it.each(["waiting", "joining", "playing", "finished"])(
    "while %s stops everything and can be repeated",
    (stage) => {
      const host = openHost();
      const guest = openGuest();
      if (stage === "playing" || stage === "finished") settle();
      if (stage === "finished") play(host.room, guest.room, X_WINS);
      for (const { room, line } of [host, guest]) {
        const first = room.close();
        expect(room.close()).toBe(first);
        expect(line.isClosed()).toBe(true);
        expect(stateOf(room).phase).toBe("closed");
      }
      vi.runAllTimers();
      expect(vi.getTimerCount()).toBe(0);
    },
  );
});

/** Games per board; each has other faults, moves and lost connections. */
const GAMES = 6;
const MAX_SECONDS = 5000;

/** One second of a player who plays at random and sometimes resigns. */
const act = (room: Room, random: () => number, cells: number) => {
  const state = stateOf(room);
  if (state.phase !== "playing") return;
  if (state.game.isOver) {
    if (state.game.gameId === 1) room.offerRematch();
    return;
  }
  if (random() < 0.002) room.resign();
  // A few tries are enough to find a free cell most of the time.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const result = room.playMove(Math.floor(random() * cells));
    if (result !== "illegal") return;
  }
};

const hasFinishedRematch = (room: Room) => {
  const state = stateOf(room);
  return state.phase === "playing" && state.game.gameId === 2 && state.game.isOver;
};

type Player = ReturnType<typeof openHost>;

/** Plays a game and a rematch while messages and connections get lost. */
const playOverBadNetwork = (
  players: readonly Player[],
  random: () => number,
  cells: number,
) => {
  network.setFaults({ loss: 0.3, repeat: 0.3, maxDelay: 1500 });
  for (let second = 0; second < MAX_SECONDS; second += 1) {
    if (players.every(({ room }) => hasFinishedRematch(room))) break;
    wait(1);
    for (const { room, line } of players) {
      act(room, random, cells);
      const chance = random();
      if (chance < 0.01) line.disconnect();
      else if (chance < 0.3) line.reconnect();
    }
  }
  // A working connection: nothing may still differ after it.
  network.setFaults({});
  for (const { line } of players) line.reconnect();
  wait(REPORT_SECONDS * 2);
};

const SEEDS = Array.from({ length: GAMES }, (_, index) => index + 1);

describe.each(CLI_VARIANTS)("over a bad network on %s", (variant) => {
  const { rows, columns } = getVariantDescriptor(variant);

  it.each(SEEDS)("both players finish with the same game (seed %i)", (seed) => {
    network = createMemoryNetwork(seed);
    const host = openHost(variant);
    const guest = openGuest();
    playOverBadNetwork([host, guest], createRandom(seed * 31), rows * columns);

    expect(stateOf(host.room).phase).toBe("playing");
    expect(stateOf(guest.room).phase).toBe("playing");
    const { moves, ending, localSymbol } = gameOf(host.room);
    const expected = { gameId: 2, isOver: true, moves, ending };
    expect(gameOf(host.room)).toMatchObject(expected);
    expect(gameOf(guest.room)).toMatchObject(expected);
    expect(gameOf(guest.room).localSymbol).not.toBe(localSymbol);
  });
});
