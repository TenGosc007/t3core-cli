import type { CliVariant, PlayerSymbol } from "@/features/Game/engine/types";

import { PLAYER_SYMBOLS } from "@/features/Game/engine/types";

/** How a game ended without a last move, and the player who lost by it. */
export type GameEnding = {
  readonly reason: "resigned" | "absent";
  readonly player: PlayerSymbol;
};

/** What both players must agree on. */
export type GameState = {
  /** Zero-based cells, oldest first. */
  readonly moves: readonly number[];
  readonly ending: GameEnding | null;
};

/** What the rules say about a list of moves from an empty board. */
export type Verdict = "running" | "finished" | "illegal";

/** Applies the rules of a board; the game engine provides it. */
export type Judge = (variant: CliVariant, moves: readonly number[]) => Verdict;

export type GameContext = {
  readonly variant: CliVariant;
  readonly localSymbol: PlayerSymbol;
  readonly judge: Judge;
};

export const NEW_GAME: GameState = { moves: [], ending: null };

const [OPENING_SYMBOL, SECOND_SYMBOL] = PLAYER_SYMBOLS;

export const getOtherSymbol = (symbol: PlayerSymbol): PlayerSymbol =>
  symbol === OPENING_SYMBOL ? SECOND_SYMBOL : OPENING_SYMBOL;

/** The player who makes the move after `count` moves; O starts every game. */
export const getMover = (count: number): PlayerSymbol =>
  count % 2 === 0 ? OPENING_SYMBOL : SECOND_SYMBOL;

export const isGameOver = (
  { moves, ending }: GameState,
  { variant, judge }: GameContext,
): boolean => ending !== null || judge(variant, moves) === "finished";

const isSameEnding = (a: GameEnding | null, b: GameEnding | null): boolean =>
  a === b || (a?.reason === b?.reason && a?.player === b?.player);

/**
 * Picks one of two endings, the same one for both players whatever they
 * learned first: a resignation before an absence, then the one O lost by.
 */
const pickEnding = (
  a: GameEnding | null,
  b: GameEnding | null,
): GameEnding | null => {
  if (a === null || b === null) return a ?? b;
  if (a.reason !== b.reason) return a.reason === "resigned" ? a : b;
  return a.player === OPENING_SYMBOL ? a : b;
};

/**
 * The ending an opponent may report: their own resignation, our absence, or
 * the one we already have. Any other would let them end the game for us.
 */
const getCredibleEnding = (
  remote: GameEnding | null,
  local: GameEnding | null,
  localSymbol: PlayerSymbol,
): GameEnding | null => {
  if (remote === null || isSameEnding(remote, local)) return remote;
  const loser =
    remote.reason === "absent" ? localSymbol : getOtherSymbol(localSymbol);
  return remote.player === loser ? remote : null;
};

const startsWith = (list: readonly number[], start: readonly number[]) =>
  start.every((move, index) => list[index] === move);

/** The longer of two move lists, or null when they contradict each other. */
const mergeMoves = (
  local: readonly number[],
  remote: readonly number[],
  { variant, localSymbol, judge }: GameContext,
): readonly number[] | null => {
  if (remote.length <= local.length) {
    return startsWith(local, remote) ? local : null;
  }
  // Only the opponent's next move can be new to us.
  const isNextMove =
    remote.length === local.length + 1 &&
    getMover(local.length) !== localSymbol &&
    startsWith(remote, local);
  return isNextMove && judge(variant, remote) !== "illegal" ? remote : null;
};

/**
 * Combines our game with the one the opponent reports. Returns `local` itself
 * when nothing changes, and null when the two cannot be the same game.
 *
 * The result does not depend on which message arrives first, so both players
 * end with the same game. A move that finishes the board beats a resignation
 * or absence that crossed it on the way.
 */
export const mergeGames = (
  local: GameState,
  remote: GameState,
  context: GameContext,
): GameState | null => {
  const moves = mergeMoves(local.moves, remote.moves, context);
  if (moves === null) return null;
  const credible = getCredibleEnding(
    remote.ending,
    local.ending,
    context.localSymbol,
  );
  const picked = pickEnding(local.ending, credible);
  const ending =
    picked !== null && context.judge(context.variant, moves) === "finished"
      ? null
      : picked;
  return moves === local.moves && isSameEnding(ending, local.ending)
    ? local
    : { moves, ending };
};
