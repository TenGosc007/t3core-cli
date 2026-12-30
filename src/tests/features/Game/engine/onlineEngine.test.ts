import type { GameEngine, OnlineLink, OnlineLinkState } from "@/features/Game/engine";
import type { CliVariant } from "@/features/Game/engine/types";
import type { Room } from "@/features/Online/session/types";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createOnlineEngine } from "@/features/Game/engine";
import { CLI_VARIANTS } from "@/features/Game/engine/types";
import { createRoom } from "@/features/Online/session/createRoom";
import { createOnlineLink } from "@/features/Online/session/onlineLink";

import { judgeMoves } from "../../../helpers/judgeMoves";
import { createMemoryNetwork, createRandom } from "../../../helpers/memoryNetwork";

const CODE = "ABCDEFGHJKMNPQRS";
const X_WINS = [1, 0, 2, 3, 4, 6];

let network: ReturnType<typeof createMemoryNetwork>;
let rooms: Room[];
let engines: GameEngine[];

beforeEach(() => {
  vi.useFakeTimers();
  network = createMemoryNetwork();
  rooms = [];
  engines = [];
});

afterEach(() => {
  for (const engine of engines) engine.dispose();
  for (const room of rooms) void room.close();
  vi.runAllTimers();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});

const settle = () => vi.advanceTimersByTime(5);
const wait = (seconds: number) => vi.advanceTimersByTime(seconds * 1000);

const openRooms = (variant: CliVariant = "classic-3x3") => {
  const common = { code: CODE, judge: judgeMoves };
  const open = (options: Parameters<typeof createRoom>[0]) => {
    const room = createRoom(options);
    rooms.push(room);
    settle();
    return room;
  };
  const hostLine = network.connect();
  const host = open({
    ...common,
    role: "host",
    variant,
    hostSymbol: "O",
    openTransport: hostLine.openTransport,
  });
  const guestLine = network.connect();
  const guest = open({
    ...common,
    role: "guest",
    appVersion: "5.0.0",
    canShowBoard: () => true,
    openTransport: guestLine.openTransport,
  });
  settle();
  return { host, guest, hostLine, guestLine };
};

const createEngine = (link: OnlineLink) => {
  const engine = createOnlineEngine(link);
  engines.push(engine);
  return engine;
};

const startEngine = (room: Room) => {
  const engine = createEngine(createOnlineLink(room));
  void engine.start();
  return engine;
};

const openGame = (variant?: CliVariant) => {
  const opened = openRooms(variant);
  return { ...opened, o: startEngine(opened.host), x: startEngine(opened.guest) };
};

const play = async (o: GameEngine, x: GameEngine, moves: readonly number[]) => {
  for (const [index, cell] of moves.entries()) {
    const engine = index % 2 === 0 ? o : x;
    expect(await engine.playMove(cell)).toEqual({ status: "success", value: undefined });
    settle();
  }
};

/** What both players must agree on. */
const resultOf = (engine: GameEngine) => {
  const { phase, board, moves, gameStatus } = engine.getSnapshot();
  return { phase, board, moves, gameStatus };
};

const statusOf = (engine: GameEngine) => engine.getSnapshot().gameStatus;

/** A room the test controls directly. */
const createFakeLink = (game: Partial<OnlineLinkState["game"]> = {}) => {
  const listeners = new Set<() => void>();
  let state: OnlineLinkState = {
    connection: "online",
    isOpen: true,
    game: {
      gameId: 1,
      variant: "classic-3x3",
      localSymbol: "O",
      moves: [],
      ending: null,
      opponent: "online",
      canClaimAbsence: false,
      rematch: { local: false, opponent: false },
      ...game,
    },
  };
  const playMove = vi.fn<OnlineLink["playMove"]>(() => "played");
  const link: OnlineLink = {
    subscribe: (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    getState: () => state,
    playMove,
    offerRematch: vi.fn(),
  };
  return {
    link,
    playMove,
    listeners,
    change: (next: Partial<OnlineLinkState>) => {
      state = { ...state, ...next };
      for (const listener of listeners) listener();
    },
  };
};

describe("an online game", () => {
  it("lets only the player to move play", async () => {
    const { o, x } = openGame();
    expect(o.getSnapshot()).toMatchObject({
      mode: "pvp",
      phase: "human-turn",
      canPlay: true,
      timed: false,
      humanSymbol: null,
      online: { gameId: 1, localSymbol: "O", connection: "online", isOpen: true },
    });
    expect(x.getSnapshot()).toMatchObject({ phase: "remote-turn", canPlay: false });
    expect(await x.playMove(0)).toEqual({ status: "rejected", reason: "wrong_turn" });

    await play(o, x, [4]);
    expect(o.getSnapshot()).toMatchObject({ phase: "remote-turn", canPlay: false });
    expect(x.getSnapshot()).toMatchObject({ phase: "human-turn", canPlay: true });
    expect(await x.playMove(4)).toEqual({ status: "rejected", reason: "already_selected" });
    expect(await x.playMove(9)).toEqual({ status: "rejected", reason: "invalid_index" });
  });

  it.each(CLI_VARIANTS)(
    "ends the same for both players on %s over a bad connection",
    async (variant) => {
      const { o, x } = openGame(variant);
      network.setFaults({ loss: 0.3, repeat: 0.3, maxDelay: 3000 });
      const random = createRandom(11);
      const isRunning = () => [o, x].some((engine) => statusOf(engine).status === "running");
      for (let turn = 0; turn < 60 && isRunning(); turn += 1) {
        const engine = [o, x].find((side) => side.getSnapshot().canPlay);
        const legal = engine?.getSnapshot().legalMoves ?? [];
        await engine?.playMove(legal[Math.floor(random() * legal.length)] ?? -1);
        wait(6);
      }
      if (isRunning()) rooms[1]?.resign();
      network.setFaults({});
      wait(12);

      expect(o.getSnapshot().phase).toBe("finished");
      expect(o.getSnapshot().movesCount).toBeGreaterThan(4);
      expect(resultOf(x)).toEqual(resultOf(o));
    },
  );

  it("has neither undo nor pause", async () => {
    const { o, x } = openGame();
    await play(o, x, [4, 0]);
    expect(o.undoTo(0)).toEqual({ status: "rejected", reason: "disabled" });
    expect(o.stop()).toEqual({ status: "rejected", reason: "disabled" });
    expect(o.getSnapshot().history).toEqual([{ ply: 2 }]);
    expect(o.getSnapshot().canPlay).toBe(true);
    expect(o.getTurnElapsedMs()).toBeNull();
  });
});

describe("an ending without a last move", () => {
  it("is a resignation for both players", async () => {
    const { host, o, x } = openGame();
    await play(o, x, [4]);
    const phases: string[] = [];
    o.subscribe(() => phases.push(o.getSnapshot().phase));
    host.resign();
    settle();
    const result = { status: "win", winner: "X", reason: "resignation", lines: [] };
    expect(statusOf(o)).toEqual(result);
    expect(statusOf(x)).toEqual(result);
    // No frame shows a running game on the way.
    expect(phases).toEqual(["finished"]);
  });

  it("is an abandonment when the opponent stays away", () => {
    const { host, guestLine, o } = openGame();
    guestLine.disconnect();
    wait(61);
    expect(o.getSnapshot().online).toMatchObject({ opponent: "away", canClaimAbsence: true });
    host.claimAbsence();
    expect(statusOf(o)).toMatchObject({ winner: "O", reason: "abandonment" });
  });

  it("gives way to a finishing move that crossed it", async () => {
    const { host, o, x } = openGame();
    await play(o, x, X_WINS.slice(0, -1));
    // X wins at the moment O gives up.
    await x.playMove(6);
    host.resign();
    expect(statusOf(o)).toMatchObject({ reason: "resignation" });
    settle();
    wait(6);
    expect(statusOf(o)).toMatchObject({ winner: "X", reason: "line" });
    expect(resultOf(o)).toEqual(resultOf(x));
  });

  it("keeps a move that crossed it", async () => {
    const { host, o, x } = openGame();
    await play(o, x, [4]);
    await x.playMove(0);
    host.resign();
    wait(6);
    expect(statusOf(o)).toMatchObject({ winner: "X", reason: "resignation" });
    expect(o.getSnapshot().movesCount).toBe(2);
    expect(resultOf(o)).toEqual(resultOf(x));
  });

  it("changes from an absence to a resignation", () => {
    const { link, change } = createFakeLink();
    const engine = createEngine(link);
    void engine.start();
    const { game } = link.getState();
    change({ game: { ...game, ending: { reason: "absent", player: "X" } } });
    expect(statusOf(engine)).toMatchObject({ winner: "O", reason: "abandonment" });
    change({ game: { ...game, ending: { reason: "resigned", player: "X" } } });
    expect(statusOf(engine)).toMatchObject({ winner: "O", reason: "resignation" });
  });
});

describe("a rematch", () => {
  it("starts with swapped symbols once both players want it", async () => {
    const { o, x } = openGame();
    await play(o, x, X_WINS);
    await o.restart();
    settle();
    expect(o.getSnapshot().phase).toBe("finished");
    expect(x.getSnapshot().online?.rematch).toEqual({ local: false, opponent: true });
    await x.restart();
    settle();
    expect(x.getSnapshot()).toMatchObject({
      phase: "human-turn",
      movesCount: 0,
      online: { gameId: 2, localSymbol: "O" },
    });
    expect(o.getSnapshot()).toMatchObject({
      phase: "remote-turn",
      online: { gameId: 2, localSymbol: "X" },
    });
    await play(x, o, [4, 0]);
    expect(o.getSnapshot().moves).toEqual(x.getSnapshot().moves);
    expect(o.getSnapshot().movesCount).toBe(2);
  });
});

describe("the connection", () => {
  it("blocks moves while it is down and keeps the board", async () => {
    const { hostLine, o, x } = openGame();
    await play(o, x, [4, 0]);
    const { board, moves, history } = o.getSnapshot();
    hostLine.disconnect();
    expect(o.getSnapshot()).toMatchObject({ canPlay: false, online: { connection: "offline" } });
    expect(await o.playMove(1)).toEqual({ status: "rejected", reason: "not_connected" });
    // The same objects, so the board does not have to be drawn again.
    expect(o.getSnapshot().board).toBe(board);
    expect(o.getSnapshot().moves).toBe(moves);
    expect(o.getSnapshot().history).toBe(history);

    hostLine.reconnect();
    expect(o.getSnapshot().canPlay).toBe(true);
    await play(o, x, [1]);
    expect(x.getSnapshot().movesCount).toBe(3);
  });

  it("blocks moves in a game the room closed unfinished", async () => {
    const { link, playMove, change } = createFakeLink();
    const engine = createEngine(link);
    void engine.start();
    change({ isOpen: false });
    playMove.mockReturnValue("no-game");
    expect(engine.getSnapshot()).toMatchObject({ canPlay: false, online: { isOpen: false } });
    expect(await engine.playMove(0)).toEqual({ status: "rejected", reason: "game_finished" });
    expect(engine.getSnapshot().movesCount).toBe(0);
  });

  it("never runs ahead of the room at the move limit", async () => {
    const { link, playMove } = createFakeLink();
    playMove.mockReturnValue("illegal");
    const engine = createEngine(link);
    void engine.start();
    expect(await engine.playMove(0)).toEqual({ status: "rejected", reason: "move_limit" });
    expect(engine.getSnapshot().movesCount).toBe(0);
  });
});

describe("the life of the engine", () => {
  it("shows a game that is already running", async () => {
    const { host, o, x } = openGame();
    await play(o, x, [4, 0, 1]);
    const late = startEngine(host);
    expect(resultOf(late)).toEqual(resultOf(o));
  });

  it("follows nothing until it starts, then catches up", () => {
    const { link, listeners, change } = createFakeLink();
    const engine = createEngine(link);
    expect(listeners.size).toBe(0);
    expect(engine.getSnapshot()).toMatchObject({ phase: "idle", canPlay: false });
    change({ game: { ...link.getState().game, moves: [4, 0] } });
    void engine.start();
    expect(engine.getSnapshot()).toMatchObject({ phase: "human-turn", movesCount: 2 });
  });

  it("survives StrictMode's remount with one subscription", () => {
    const { link, listeners } = createFakeLink();
    const engine = createEngine(link);
    void engine.start();
    engine.stop();
    const before = engine.getSnapshot();
    void engine.start();
    expect(listeners.size).toBe(1);
    expect(engine.getSnapshot()).toBe(before);
  });

  it("stops following on dispose and leaves the room open", async () => {
    const { host, o, x } = openGame();
    const listener = vi.fn();
    o.subscribe(listener);
    o.dispose();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(o.getSnapshot()).toMatchObject({ phase: "disposed", canPlay: false });
    expect(host.playMove(4)).toBe("played");
    settle();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(x.getSnapshot().movesCount).toBe(1);
    expect(host.getSnapshot().room.phase).toBe("playing");
    expect(await o.start()).toEqual({ status: "rejected", reason: "disposed" });
    expect(await o.restart()).toEqual({ status: "rejected", reason: "disposed" });
    expect(await o.playMove(0)).toEqual({ status: "rejected", reason: "disposed" });
  });
});
