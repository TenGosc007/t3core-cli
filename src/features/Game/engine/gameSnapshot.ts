import type {
  GameMode,
  GameSnapshot,
  RankedGame,
  RankedSummary,
  SessionSnapshot,
} from "./types";

import { getHistoryEntries } from "./history";

/** What t3core does not know about a game. */
type SnapshotDetails = {
  mode: GameMode;
  ranked?: RankedGame | null;
  rankedSummary?: RankedSummary | null;
  online?: GameSnapshot["online"];
};

/** The state the UI sees, from a t3core session and the CLI's own details. */
export const toGameSnapshot = (
  session: SessionSnapshot,
  { mode, ranked = null, rankedSummary = null, online = null }: SnapshotDetails,
): GameSnapshot => ({
  mode,
  ranked,
  online,
  phase: session.phase,
  timed: session.timing !== null,
  variant: session.variant,
  board: session.board,
  vanishing: session.vanishing,
  ultimate: session.ultimate,
  legalMoves: session.legalMoves,
  currentPlayer: session.currentPlayer,
  gameStatus: session.gameStatus,
  humanSymbol: session.humanSymbol,
  players: session.players,
  canPlay: session.canPlay,
  movesCount: session.movesCount,
  moves: session.moves,
  error: session.error,
  history: getHistoryEntries(session),
  rankedSummary,
});
