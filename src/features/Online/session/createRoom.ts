import type { RoomMessage } from "../protocol/messages";
import type { GameContext, Judge } from "./gameState";
import type { Match } from "./match";
import type {
  CloseReason,
  Room,
  RoomGame,
  RoomSnapshot,
  RoomState,
  WaitingNotice,
} from "./types";
import type { OnlinePlayResult } from "@/features/Game/engine";
import type { CliVariant, PlayerSymbol } from "@/features/Game/engine/types";
import type {
  ConnectionState,
  OpenTransport,
} from "@/services/network/transport";

import { MAX_MOVES, PROTOCOL_VERSION } from "../protocol/messages";
import { openChannel } from "./channel";
import { getMover, getOtherSymbol } from "./gameState";
import {
  addMove,
  AWAY_SECONDS,
  canClaimAbsence,
  countSilence,
  createMatch,
  endMatch,
  markAway,
  offerRematch,
  receiveState,
  restartSilence,
  toRoomGame,
  toStateMessage,
} from "./match";

type CommonOptions = {
  code: string;
  openTransport: OpenTransport;
  judge: Judge;
};

export type HostOptions = CommonOptions & {
  role: "host";
  variant: CliVariant;
  /** The host's symbol in the first game. */
  hostSymbol: PlayerSymbol;
};

export type GuestOptions = CommonOptions & {
  role: "guest";
  appVersion: string;
  /** Whether our terminal can show the board the host chose. */
  canShowBoard: (variant: CliVariant) => boolean;
};

type MessageOf<Type extends RoomMessage["type"]> = Extract<
  RoomMessage,
  { type: Type }
>;

/** The guest the host offered the game to; the game starts with its answer. */
type Offer = { readonly guestId: string; readonly silence: number };

type Phase =
  | {
      readonly name: "waiting";
      readonly notice: WaitingNotice | null;
      readonly offer: Offer | null;
    }
  | { readonly name: "joining"; readonly seconds: number }
  | {
      readonly name: "playing";
      readonly match: Match;
      readonly opponentId: string;
      /** Number of the opponent's newest message; older ones are ignored. */
      readonly lastSeq: number;
    }
  | {
      readonly name: "closed";
      readonly reason: CloseReason;
      readonly match: Match | null;
    };

type Playing = Extract<Phase, { name: "playing" }>;

const SECOND_MS = 1000;
/** Seconds between two regular reports of the whole game. */
const REPORT_SECONDS = 5;
/** Seconds between two attempts to reach the host. */
const HELLO_SECONDS = 3;
/** Seconds without an answer after which joining says so. */
const NO_ANSWER_SECONDS = 15;

const getUpdateReason = (role: "host" | "guest", theirVersion: number) => {
  const isOursOlder = PROTOCOL_VERSION < theirVersion;
  return (role === "host") === isOursOlder
    ? "host-must-update"
    : "guest-must-update";
};

const toRoomState = (phase: Phase): RoomState => {
  switch (phase.name) {
    case "waiting":
      return { phase: "waiting", notice: phase.notice };
    case "joining":
      return {
        phase: "joining",
        noAnswer: phase.seconds >= NO_ANSWER_SECONDS,
      };
    case "playing":
      return { phase: "playing", game: toRoomGame(phase.match) };
    case "closed":
      return {
        phase: "closed",
        reason: phase.reason,
        game: phase.match && toRoomGame(phase.match),
      };
  }
};

const isSameValue = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const entries = Object.entries(a);
  const other = new Map(Object.entries(b));
  return (
    entries.length === other.size &&
    entries.every(([key, value]) => isSameValue(value, other.get(key)))
  );
};

const getGame = (room: RoomState): RoomGame | null =>
  "game" in room ? room.game : null;

/** Keeps the previous game object, so a view can compare references. */
const reuseGame = (next: RoomState, previous: RoomState): RoomState => {
  const game = getGame(previous);
  if (game === null || !isSameValue(getGame(next), game)) return next;
  return next.phase === "playing" || next.phase === "closed"
    ? { ...next, game }
    : next;
};

/**
 * A private room of two players. It opens the connection at once and works
 * until `close()`, so its owner must call that on every way out.
 *
 * Both players hold the whole game and report it after every change and every
 * few seconds, so nothing has to be confirmed or repeated.
 */
export const createRoom = (options: HostOptions | GuestOptions): Room => {
  const { role, judge } = options;
  const listeners = new Set<() => void>();
  /** Guests that declined or left; a late copy of their hello is ignored. */
  const dismissedGuests = new Set<string>();
  let connection: ConnectionState = "connecting";
  let phase: Phase =
    role === "host"
      ? { name: "waiting", notice: null, offer: null }
      : { name: "joining", seconds: 0 };
  let snapshot: RoomSnapshot = { connection, room: toRoomState(phase) };
  let secondsToReport = REPORT_SECONDS;
  let closing: Promise<void> | null = null;

  const publish = () => {
    const room = reuseGame(toRoomState(phase), snapshot.room);
    const next = { connection, room };
    if (isSameValue(next, snapshot)) return;
    snapshot = next;
    for (const listener of [...listeners]) listener();
  };

  const setPhase = (next: Phase) => {
    phase = next;
    publish();
  };

  const report = (match: Match, left = false) => {
    secondsToReport = REPORT_SECONDS;
    channel.send(toStateMessage(match, left));
  };

  /** Applies our own change and tells the opponent. */
  const update = (playing: Playing, match: Match) => {
    if (match === playing.match) return;
    report(match);
    setPhase({ ...playing, match });
  };

  const finish = (reason: CloseReason, match: Match | null = null) => {
    clearInterval(timer);
    closing = channel.close();
    setPhase({ name: "closed", reason, match });
  };

  const startGame = (
    message: RoomMessage,
    context: Pick<GameContext, "variant" | "localSymbol">,
  ): Playing => ({
    name: "playing",
    match: createMatch({ ...context, judge }),
    opponentId: message.from,
    lastSeq: message.seq,
  });

  const receiveReport = (playing: Playing, message: MessageOf<"state">) => {
    const result = receiveState(playing.match, message);
    if (result === null) {
      finish("conflict", playing.match);
      return;
    }
    // A rematch that just started must reach the opponent at once too.
    if (result.isOpponentBehind) report(result.match);
    setPhase({ ...playing, match: result.match, lastSeq: message.seq });
  };

  const receiveWhilePlaying = (playing: Playing, message: RoomMessage) => {
    if (message.from !== playing.opponentId) {
      if (message.type === "hello") {
        channel.send({ type: "full", to: message.from });
      }
      return;
    }
    // The broker sends `offline` late and with an old number.
    if (message.type === "offline") {
      setPhase({ ...playing, match: markAway(playing.match) });
      return;
    }
    if (message.seq <= playing.lastSeq) return;
    if (message.type === "state") receiveReport(playing, message);
    // The host left before our first report reached it.
    if (message.type === "leave") finish("host-left", playing.match);
  };

  // --- Host: waiting for a guest ---

  const answerHello = (
    host: HostOptions,
    offer: Offer | null,
    { from }: RoomMessage,
  ) => {
    if (dismissedGuests.has(from)) return;
    const isTaken =
      offer !== null && offer.guestId !== from && offer.silence < AWAY_SECONDS;
    if (isTaken) {
      channel.send({ type: "full", to: from });
      return;
    }
    channel.send({
      type: "welcome",
      to: from,
      gameId: 1,
      variant: host.variant,
      hostSymbol: host.hostSymbol,
    });
    setPhase({
      name: "waiting",
      notice: null,
      offer: { guestId: from, silence: 0 },
    });
  };

  const dismissGuest = (guestId: string, notice: WaitingNotice | null) => {
    dismissedGuests.add(guestId);
    setPhase({ name: "waiting", notice, offer: null });
  };

  const receiveWhileWaiting = (
    host: HostOptions,
    offer: Offer | null,
    message: RoomMessage,
  ) => {
    if (message.type === "hello") {
      answerHello(host, offer, message);
      return;
    }
    if (offer === null || message.from !== offer.guestId) return;
    if (message.type === "decline") {
      dismissGuest(message.from, "guest-cannot-show-board");
    }
    // A guest can also leave right after its first report, which was lost.
    if (message.type === "leave" || (message.type === "state" && message.left)) {
      dismissGuest(message.from, null);
    } else if (message.type === "state") {
      receiveReport(
        startGame(message, {
          variant: host.variant,
          localSymbol: host.hostSymbol,
        }),
        message,
      );
    }
  };

  // --- Guest: looking for the host ---

  const sayHello = (guest: GuestOptions) =>
    channel.send({ type: "hello", appVersion: guest.appVersion });

  const acceptWelcome = (
    guest: GuestOptions,
    message: MessageOf<"welcome">,
  ) => {
    if (!guest.canShowBoard(message.variant)) {
      channel.send({ type: "decline", reason: "terminal-too-narrow" });
      finish("cannot-show-board");
      return;
    }
    const playing = startGame(message, {
      variant: message.variant,
      localSymbol: getOtherSymbol(message.hostSymbol),
    });
    report(playing.match);
    setPhase(playing);
  };

  const receiveWhileJoining = (guest: GuestOptions, message: RoomMessage) => {
    if (message.type === "leave") finish("host-left");
    if (message.type !== "welcome" && message.type !== "full") return;
    if (message.to !== channel.playerId) return;
    if (message.type === "full") finish("room-full");
    else acceptWelcome(guest, message);
  };

  // --- Connection and time ---

  const receive = (message: RoomMessage) => {
    if (phase.name === "playing") {
      receiveWhilePlaying(phase, message);
    } else if (phase.name === "waiting" && options.role === "host") {
      receiveWhileWaiting(options, phase.offer, message);
    } else if (phase.name === "joining" && options.role === "guest") {
      receiveWhileJoining(options, message);
    }
  };

  const receiveOtherVersion = (version: number) => {
    const reason = getUpdateReason(role, version);
    if (phase.name === "waiting") {
      channel.send({ type: "version" });
      setPhase({ ...phase, notice: reason });
    }
    if (phase.name === "joining") finish(reason);
  };

  const changeConnection = (state: ConnectionState) => {
    if (closing !== null) return;
    connection = state;
    if (state === "online" && options.role === "guest" && phase.name === "joining") {
      sayHello(options);
    }
    if (state === "online" && phase.name === "playing") {
      report(phase.match);
      phase = { ...phase, match: restartSilence(phase.match) };
    }
    publish();
  };

  const tickPlaying = (playing: Playing) => {
    setPhase({ ...playing, match: countSilence(playing.match) });
    secondsToReport -= 1;
    if (secondsToReport <= 0 && playing.match.opponent !== "left") {
      report(playing.match);
    }
  };

  const tickWaiting = (waiting: Extract<Phase, { name: "waiting" }>) => {
    const { offer } = waiting;
    if (offer === null) return;
    phase = { ...waiting, offer: { ...offer, silence: offer.silence + 1 } };
  };

  const tickJoining = (guest: GuestOptions, seconds: number) => {
    if (seconds % HELLO_SECONDS === 0) sayHello(guest);
    setPhase({ name: "joining", seconds });
  };

  const tick = () => {
    if (connection !== "online") return;
    if (phase.name === "playing") tickPlaying(phase);
    if (phase.name === "waiting") tickWaiting(phase);
    if (phase.name === "joining" && options.role === "guest") {
      tickJoining(options, phase.seconds + 1);
    }
  };

  const channel = openChannel({
    code: options.code,
    role,
    openTransport: options.openTransport,
    onMessage: (message) => {
      if (closing === null) receive(message);
    },
    onOtherVersion: (version) => {
      if (closing === null) receiveOtherVersion(version);
    },
    onStateChange: changeConnection,
  });
  const timer = setInterval(tick, SECOND_MS);

  // --- Commands ---

  const getPlayError = (cell: number): OnlinePlayResult | null => {
    if (phase.name !== "playing") return "no-game";
    const { isOver, context, state } = phase.match;
    if (isOver) return "game-over";
    if (getMover(state.moves.length) !== context.localSymbol) {
      return "opponent-turn";
    }
    if (connection !== "online") return "not-connected";
    // A longer game would not fit in a message; only giving up is left.
    if (state.moves.length >= MAX_MOVES) return "illegal";
    return judge(context.variant, [...state.moves, cell]) === "illegal"
      ? "illegal"
      : null;
  };

  return {
    subscribe: (callback) => {
      // A wrapper of its own, so the same callback can be registered twice.
      const listener = () => callback();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    playMove: (cell) => {
      const error = getPlayError(cell);
      if (error !== null || phase.name !== "playing") return error ?? "no-game";
      update(phase, addMove(phase.match, cell));
      return "played";
    },
    resign: () => {
      if (phase.name !== "playing") return;
      const { localSymbol } = phase.match.context;
      update(
        phase,
        endMatch(phase.match, { reason: "resigned", player: localSymbol }),
      );
    },
    claimAbsence: () => {
      if (phase.name !== "playing" || connection !== "online") return;
      if (!canClaimAbsence(phase.match)) return;
      const player = getOtherSymbol(phase.match.context.localSymbol);
      update(phase, endMatch(phase.match, { reason: "absent", player }));
    },
    offerRematch: () => {
      if (phase.name !== "playing" || phase.match.rematch.local) return;
      update(phase, offerRematch(phase.match));
    },
    close: () => {
      if (closing !== null) return closing;
      if (phase.name === "playing") {
        const { localSymbol } = phase.match.context;
        const match = endMatch(phase.match, {
          reason: "resigned",
          player: localSymbol,
        });
        report(match, true);
        finish("left", match);
      } else {
        channel.send({ type: "leave" });
        finish("left");
      }
      return closing ?? Promise.resolve();
    },
  };
};
