import type { EngineError, PlayMoveResult } from "../engine/gameEngine";

type MoveRejection = Extract<PlayMoveResult, { status: "rejected" }>["reason"];

/** Message for each refusal; null means the refusal needs no feedback. */
const REJECTION_MESSAGES: Record<
  MoveRejection,
  ((field: number) => string) | null
> = {
  already_selected: (field) => `Field ${field} already selected`,
  illegal_move: (field) => `Field ${field} cannot be selected`,
  invalid_index: (field) => `Field ${field} does not exist`,
  not_started: () => "The game has not started yet",
  paused: () => "The game is paused",
  game_finished: () => "The game is over",
  session_error: () => "The AI failed — restart the game",
  // Another move is still in progress, or the game was closed.
  busy: null,
  disposed: null,
};

export const formatEngineError = (error: EngineError): string =>
  `AI error: ${error.message}`;

/** Maps a failed move to a message for the player, or null when none. */
export const getMoveError = (
  result: PlayMoveResult,
  index: number,
): string | null => {
  switch (result.status) {
    case "rejected":
      return REJECTION_MESSAGES[result.reason]?.(index + 1) ?? null;
    case "error":
      return formatEngineError(result.error);
    default:
      return null;
  }
};
