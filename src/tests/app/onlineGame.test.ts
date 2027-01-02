import type { Room } from "@/features/Online/session/types";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useActiveRoomStore } from "@/features/Online/session/activeRoom";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { onlineApp } from "../helpers/onlineApp";
import { flush, KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

// The app hosts on 3×3 and plays O; the friend is a room without a screen.

vi.mock("@/services/network/mqttTransport", () => ({
  createMqttTransport: () => onlineApp.openTransport,
}));

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: true }),
    save: () => {},
  }),
}));

let app: RenderedApp;
let friend: Room;

beforeEach(() => {
  onlineApp.reset();
  // The rooms count seconds with intervals; everything else runs as usual.
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
});

afterEach(async () => {
  app.unmount();
  void friend.close();
  await vi.waitFor(() => expect(useActiveRoomStore.getState().active).toBeNull());
  vi.useRealTimers();
});

const openGame = async (options?: Parameters<typeof renderApp>[1]) => {
  app = renderApp("/room", options);
  await app.showing("Waiting for the opponent…");
  friend = onlineApp.joinAsFriend();
  await app.showing(/You:\s+O/);
};

const seconds = async (count: number) => {
  for (let i = 0; i < count; i += 1) {
    vi.advanceTimersByTime(1000);
    await flush();
  }
};

const friendGame = () => {
  const { room } = friend.getSnapshot();
  if (!("game" in room) || !room.game) throw new Error("The friend has no game");
  return room.game;
};

/** Plays the middle cell for the app, then `cell` for the friend. */
const answer = async (cell: number) => {
  await vi.waitFor(() => expect(friendGame().moves.length % 2).toBe(1));
  expect(friend.playMove(cell)).toBe("played");
  await app.showing(/You:\s+O/);
};

const connection = (side: "line" | "friendLine") => {
  const line = onlineApp[side];
  if (line === null) throw new Error(`No ${side}`);
  return line;
};

/** O wins the middle row: 5, 4, 6 against 1, 2. */
const winAsHost = async () => {
  await app.press(KEYS.enter);
  await answer(0);
  await app.press(KEYS.left, KEYS.enter);
  await answer(1);
  await app.press(KEYS.right, KEYS.right, KEYS.enter);
  await app.showing("You (O) win! 🎉");
};

describe("playing online", () => {
  it("names the players, sends moves and marks the opponent's last one", async () => {
    await openGame();
    expect(app.frame()).toContain("🌐 Online · 3×3 · You play O");
    expect(app.frame()).toContain("esc Give up");
    expect(app.frame()).not.toContain("history");
    await app.press(KEYS.enter);
    await app.showing(/Opponent:\s+X/);
    await vi.waitFor(() => expect(friendGame().moves).toEqual([4]));
    // The cursor moves, but Enter plays nothing in the opponent's turn.
    await app.press(KEYS.left, KEYS.enter);
    expect(app.frame()).toMatch(/Opponent:\s+X/);
    await answer(0);
    expect(app.frame()).toContain("‹X›");
  });

  it("works with typed input too", async () => {
    await openGame();
    useSettingsStore.setState({ arrowNav: false });
    await app.showing("Select the number of the field (1-9)");
    await app.press("5", KEYS.enter);
    await vi.waitFor(() => expect(friendGame().moves).toEqual([4]));
    await answer(0);
    await app.press("1", KEYS.enter);
    await app.showing("Field 1 is already selected");
    await app.press(KEYS.escape);
    await app.showing("Give up this game?");
    await app.press("y");
    await app.showing("You (O) lose: you gave up");
    await app.press("i");
    await app.showing("Tic-tac-toe is a two-player game");
  });

  it("rings when the opponent moves", async () => {
    await openGame({ sound: true });
    await app.press(KEYS.enter);
    await vi.waitFor(() => expect(friendGame().moves).toHaveLength(1));
    const before = app.bells();
    await answer(0);
    expect(app.bells()).toBe(before + 1);
  });

  it("says that there is no history", async () => {
    await openGame({ showHistory: true });
    await app.press("h");
    await app.showing("History is not available online");
  });
});

describe("the end of an online game", () => {
  it("offers a rematch with swapped symbols", async () => {
    await openGame();
    await winAsHost();
    expect(app.frame()).toContain("Enter: offer a rematch");
    await app.press(KEYS.enter);
    await app.showing("Waiting for the opponent to accept a rematch…");
    await vi.waitFor(() => expect(friendGame().rematch.opponent).toBe(true));
    friend.offerRematch();
    await app.showing(/Opponent:\s+O/);
    expect(app.frame()).toContain("You play X");
    expect(friend.playMove(4)).toBe("played");
    await app.showing(/You:\s+X/);
  });

  it("accepts the opponent's offer", async () => {
    await openGame();
    await winAsHost();
    await vi.waitFor(() => expect(friendGame().isOver).toBe(true));
    friend.offerRematch();
    await app.showing("The opponent wants a rematch · Enter: accept");
    await app.press(KEYS.enter);
    await app.showing(/Opponent:\s+O/);
    await vi.waitFor(() => expect(friendGame().gameId).toBe(2));
  });

  it("offers no rematch once the opponent has left", async () => {
    await openGame();
    await winAsHost();
    void friend.close();
    await app.showing("The opponent left · i: info · q: leave");
    await app.press(KEYS.enter);
    expect(app.frame()).toContain("The opponent left");
    await app.press("q");
    await app.showing("Who Starts");
  });
});

describe("giving up", () => {
  it.each(["q", KEYS.escape])("asks after %j, and n goes on", async (key) => {
    await openGame();
    await app.press(key);
    await app.showing("Give up this game?");
    await app.press("n");
    await app.showing("esc Give up");
    await app.press(KEYS.enter);
    await vi.waitFor(() => expect(friendGame().moves).toEqual([4]));
  });

  it("ends the game for both and stays in the room", async () => {
    await openGame();
    await app.press("q", "y");
    await app.showing("You (O) lose: you gave up 😞");
    expect(app.frame()).toContain("Enter: offer a rematch");
    await vi.waitFor(() =>
      expect(friendGame().ending).toEqual({ reason: "resigned", player: "O" }),
    );
  });

  it("shows the opponent's resignation and closes an open question", async () => {
    await openGame();
    await app.press("q");
    await app.showing("Give up this game?");
    friend.resign();
    await app.showing("You (O) win: the opponent gave up 🎉");
    expect(app.frame()).not.toContain("Give up this game?");
  });
});

describe("a lost connection", () => {
  it("of our own blocks moves until it is back", async () => {
    await openGame();
    connection("line").disconnect();
    await app.showing("Connection lost. Reconnecting…");
    await app.press(KEYS.enter);
    expect(app.frame()).toMatch(/You:\s+O/);
    connection("line").reconnect();
    await vi.waitFor(() => expect(app.frame()).not.toContain("Connection lost"));
    await app.press(KEYS.enter);
    await vi.waitFor(() => expect(friendGame().moves).toEqual([4]));
  });

  it("of the opponent offers a win after a minute", async () => {
    await openGame();
    connection("friendLine").disconnect();
    await app.showing("The opponent is away. Waiting…");
    await seconds(61);
    await app.showing("End the game as your win?");
    // Refused once, the offer comes back with Esc.
    await app.press("n");
    await app.showing("The opponent is away. Waiting…");
    await app.press(KEYS.escape);
    await app.showing("End the game as your win?");
    await app.press("y");
    await app.showing("You (O) win: the opponent was away 🎉");
  });

  it("withdraws the offer when the opponent returns", async () => {
    await openGame();
    connection("friendLine").disconnect();
    await seconds(61);
    await app.showing("End the game as your win?");
    connection("friendLine").reconnect();
    await vi.waitFor(() => expect(app.frame()).not.toContain("End the game as your win?"));
    await app.press("y");
    expect(app.frame()).toMatch(/You:\s+O/);
    expect(friendGame().ending).toBeNull();
  });
});

describe("a window that becomes too narrow", () => {
  it("hides the board and keeps the game", async () => {
    await openGame();
    await app.resize(18);
    // The words wrap at this width.
    await app.showing("Widen");
    await app.press(KEYS.enter);
    expect(friendGame().moves).toEqual([]);
    await app.resize(100);
    await app.showing(/You:\s+O/);
    await app.press(KEYS.enter);
    await vi.waitFor(() => expect(friendGame().moves).toEqual([4]));
  });
});

describe("redraws of an online game", () => {
  const commitsOf = async (action: () => unknown) => {
    await flush();
    const before = app.commits();
    await action();
    await flush();
    return app.commits() - before;
  };

  it("does not redraw for the regular reports", async () => {
    await openGame();
    await app.press(KEYS.enter);
    await answer(0);
    expect(await commitsOf(() => seconds(12))).toBe(0);
  });

  it("redraws once for each move", async () => {
    await openGame();
    expect(await commitsOf(() => app.press(KEYS.enter))).toBe(1);
    await vi.waitFor(() => expect(friendGame().moves).toHaveLength(1));
    expect(
      await commitsOf(async () => {
        friend.playMove(0);
        await app.showing(/You:\s+O/);
      }),
    ).toBe(1);
  });
});
