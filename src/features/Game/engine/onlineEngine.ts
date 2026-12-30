import type { GameEngine } from "./gameEngine";
import type {
  OnlineEnding,
  OnlineGame,
  OnlineLink,
  OnlineLinkState,
  OnlinePlayResult,
} from "./onlineLink";
import type { GameSnapshot, OnlineState, PlayMoveResult } from "./types";
import type { ForfeitReason } from "t3core";

import { TicTacToe } from "t3core";

import { toGameSnapshot } from "./gameSnapshot";
import { toGameMoves } from "./judgeMoves";
import { GAME_MODE } from "./types";

const FORFEIT_REASONS: Record<OnlineEnding["reason"], ForfeitReason> = {
  resigned: "resignation",
  absent: "abandonment",
};

// The session has already checked the rules, so the room calls a move illegal
// only when the game is too long for its messages.
const PLAY_RESULTS: Record<OnlinePlayResult, PlayMoveResult> = {
  played: { status: "success", value: undefined },
  "no-game": { status: "rejected", reason: "game_finished" },
  "game-over": { status: "rejected", reason: "game_finished" },
  "opponent-turn": { status: "rejected", reason: "wrong_turn" },
  "not-connected": { status: "rejected", reason: "not_connected" },
  illegal: { status: "rejected", reason: "move_limit" },
};

const createSession = ({ variant, localSymbol, moves }: OnlineGame) =>
  new TicTacToe({
    mode: "remote",
    variant,
    localSymbol,
    initialMoves: toGameMoves(moves),
  });

/** Starts the session and applies an ending, both before it returns. */
const startSession = (
  session: ReturnType<typeof createSession>,
  ending: OnlineEnding | null,
) => {
  void session.start();
  if (ending) session.forfeit(ending.player, FORFEIT_REASONS[ending.reason]);
};

const isSamePosition = (a: OnlineGame, b: OnlineGame): boolean =>
  a.gameId === b.gameId && a.moves === b.moves && a.ending === b.ending;

const toOnlineState = ({ game, connection, isOpen }: OnlineLinkState): OnlineState => ({
  gameId: game.gameId,
  localSymbol: game.localSymbol,
  connection,
  isOpen,
  opponent: game.opponent,
  canClaimAbsence: game.canClaimAbsence,
  rematch: game.rematch,
});

const canReachOpponent = ({ connection, isOpen }: OnlineLinkState): boolean =>
  isOpen && connection === "online";

/**
 * Shows the game of a room as a `GameEngine`. The room alone decides what
 * happened; the t3core session only follows it. A changed game gets a new
 * session with all its moves, because the room may also replace an ending that
 * a session could not take back, such as a resignation that crossed the last
 * move. `restart()` only asks for a rematch, and `dispose()` leaves the room open.
 */
export const createOnlineEngine = (link: OnlineLink): GameEngine => {
  const listeners = new Set<() => void>();
  let state = link.getState();
  let session = createSession(state.game);
  let unsubscribe: (() => void) | null = null;
  let isDisposed = false;

  const readSession = (): GameSnapshot => {
    const next = toGameSnapshot(session.getSnapshot(), {
      mode: GAME_MODE.pvp,
      online: toOnlineState(state),
    });
    return { ...next, canPlay: next.canPlay && canReachOpponent(state) };
  };
  let snapshot = readSession();

  const publish = (next: GameSnapshot) => {
    snapshot = next;
    for (const listener of [...listeners]) listener();
  };

  const replaceSession = () => {
    session.dispose();
    session = createSession(state.game);
    startSession(session, state.game.ending);
    publish(readSession());
  };

  const follow = () => {
    const previous = state;
    state = link.getState();
    if (!isSamePosition(previous.game, state.game)) {
      replaceSession();
      return;
    }
    // Only the connection or the opponent changed: keep the board as it is.
    publish({
      ...snapshot,
      online: toOnlineState(state),
      canPlay: session.getSnapshot().canPlay && canReachOpponent(state),
    });
  };

  return {
    subscribe: (callback) => {
      if (isDisposed) return () => {};
      // A wrapper of its own, so the same callback can be registered twice.
      const listener = () => callback();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getTurnElapsedMs: () => null,
    // Creating the engine follows nothing yet, because React may create one
    // that it never mounts.
    start: () => {
      if (isDisposed) {
        return Promise.resolve({ status: "rejected", reason: "disposed" });
      }
      if (unsubscribe === null) {
        unsubscribe = link.subscribe(follow);
        state = link.getState();
        replaceSession();
      }
      return Promise.resolve({ status: "success", value: undefined });
    },
    playMove: (index) => {
      const { canPlay, legalMoves } = session.getSnapshot();
      // The session names the exact reason of a refusal. It must never play a
      // move itself, or it would run ahead of the room.
      return canPlay && legalMoves.includes(index)
        ? Promise.resolve(PLAY_RESULTS[link.playMove(index)])
        : session.playMove(index);
    },
    restart: () => {
      if (isDisposed) {
        return Promise.resolve({ status: "rejected", reason: "disposed" });
      }
      link.offerRematch();
      return Promise.resolve({ status: "success", value: undefined });
    },
    stop: () => session.stop(),
    undoTo: (ply) => session.undoTo(ply),
    dispose: () => {
      if (isDisposed) return;
      isDisposed = true;
      unsubscribe?.();
      session.dispose();
      publish(readSession());
      listeners.clear();
    },
  };
};
