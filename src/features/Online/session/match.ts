import type { RoomMessage } from "../protocol/messages";
import type { OutgoingMessage } from "./channel";
import type { GameContext, GameState } from "./gameState";
import type { RoomGame } from "./types";
import type { OnlineEnding, OpponentStatus } from "@/features/Game/engine";

import { getOtherSymbol, isGameOver, mergeGames, NEW_GAME } from "./gameState";

// The room counts seconds in which our own connection worked, not wall-clock
// time: a computer that slept for an hour must not blame the opponent.

/** Seconds without a message after which the opponent counts as away. */
export const AWAY_SECONDS = 15;
/** Seconds without a message after which the game may be ended as a win. */
const ABSENT_SECONDS = 60;

/** One game of the room and what we know about the opponent; immutable. */
export type Match = {
  readonly gameId: number;
  readonly context: GameContext;
  readonly state: GameState;
  readonly isOver: boolean;
  readonly opponent: OpponentStatus;
  /** Seconds since the opponent's last message. */
  readonly silence: number;
  readonly rematch: RoomGame["rematch"];
};

type StateMessage = Extract<RoomMessage, { type: "state" }>;

const NO_REMATCH = { local: false, opponent: false };

export const createMatch = (context: GameContext): Match => ({
  gameId: 1,
  context,
  state: NEW_GAME,
  isOver: false,
  opponent: "online",
  silence: 0,
  rematch: NO_REMATCH,
});

const withState = (match: Match, state: GameState): Match =>
  state === match.state
    ? match
    : { ...match, state, isOver: isGameOver(state, match.context) };

/** The next game: the players swap symbols, because O always starts. */
const getNextMatch = (match: Match): Match => ({
  ...createMatch({
    ...match.context,
    localSymbol: getOtherSymbol(match.context.localSymbol),
  }),
  gameId: match.gameId + 1,
});

const startAgreedRematch = (match: Match): Match =>
  match.rematch.local && match.rematch.opponent && match.opponent !== "left"
    ? getNextMatch(match)
    : match;

export const addMove = (match: Match, cell: number): Match =>
  withState(match, { ...match.state, moves: [...match.state.moves, cell] });

/** Ends a running game without a move; a finished one stays as it is. */
export const endMatch = (match: Match, ending: OnlineEnding): Match =>
  match.isOver ? match : withState(match, { ...match.state, ending });

export const offerRematch = (match: Match): Match =>
  match.isOver && match.opponent !== "left"
    ? startAgreedRematch({
        ...match,
        rematch: { ...match.rematch, local: true },
      })
    : match;

const markLeft = (match: Match): Match => ({
  ...endMatch(match, {
    reason: "resigned",
    player: getOtherSymbol(match.context.localSymbol),
  }),
  opponent: "left",
  rematch: { ...match.rematch, opponent: false },
});

const receiveSameGame = (match: Match, message: StateMessage): Match | null => {
  const state = mergeGames(match.state, message, match.context);
  if (state === null) return null;
  const merged = withState(match, state);
  if (message.left) return markLeft(merged);
  const opponent = message.rematch && merged.isOver;
  return startAgreedRematch(
    opponent === merged.rematch.opponent
      ? merged
      : { ...merged, rematch: { ...merged.rematch, opponent } },
  );
};

/**
 * Applies the opponent's report. Returns null when the two games contradict
 * each other. `isOpponentBehind` asks for our own report at once, so the
 * opponent does not wait for the next regular one.
 */
export const receiveState = (
  match: Match,
  message: StateMessage,
): { match: Match; isOpponentBehind: boolean } | null => {
  const heard = markHeard(match);
  // The opponent starts the next game only after our offer, so its first
  // message also tells us that the offer was accepted.
  const isRematchStart =
    message.gameId === match.gameId + 1 && match.rematch.local;
  const current = isRematchStart ? getNextMatch(heard) : heard;
  if (message.gameId !== current.gameId) {
    return {
      match: heard,
      isOpponentBehind: message.gameId < current.gameId,
    };
  }
  const next = receiveSameGame(current, message);
  return (
    next && {
      match: next,
      isOpponentBehind:
        next.gameId !== message.gameId ||
        message.moves.length < next.state.moves.length,
    }
  );
};

/** A message arrived from the opponent. */
const markHeard = (match: Match): Match =>
  match.opponent === "left" ||
  (match.opponent === "online" && match.silence === 0)
    ? match
    : { ...match, opponent: "online", silence: 0 };

/** Our own connection is back: give the opponent the full time again. */
export const restartSilence = (match: Match): Match => ({
  ...match,
  silence: 0,
});

/** The broker reports that the opponent's connection broke. */
export const markAway = (match: Match): Match =>
  match.opponent === "online" ? { ...match, opponent: "away" } : match;

/** One more second without a message from the opponent. */
export const countSilence = (match: Match): Match => {
  if (match.opponent === "left") return match;
  const silence = match.silence + 1;
  return {
    ...match,
    silence,
    opponent: silence >= AWAY_SECONDS ? "away" : match.opponent,
  };
};

export const canClaimAbsence = ({ isOver, opponent, silence }: Match) =>
  !isOver && opponent === "away" && silence >= ABSENT_SECONDS;

export const toStateMessage = (match: Match, left = false): OutgoingMessage => ({
  type: "state",
  gameId: match.gameId,
  moves: [...match.state.moves],
  ending: match.state.ending,
  rematch: match.rematch.local,
  left,
});

export const toRoomGame = (match: Match): RoomGame => ({
  gameId: match.gameId,
  variant: match.context.variant,
  localSymbol: match.context.localSymbol,
  moves: match.state.moves,
  ending: match.state.ending,
  isOver: match.isOver,
  opponent: match.opponent,
  canClaimAbsence: canClaimAbsence(match),
  rematch: match.rematch,
});
