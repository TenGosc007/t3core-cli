import type {
  EngineError,
  GameSnapshot,
  PlayMoveResult,
} from "../engine/gameEngine";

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

/**
 * Whether the field holds the symbol that the current player's move removes.
 * It keeps its field until the move ends, so the player cannot play there.
 */
const isOwnVanishingField = (
  { vanishing, currentPlayer }: Pick<GameSnapshot, "vanishing" | "currentPlayer">,
  index: number,
): boolean => vanishing?.[currentPlayer] === index;

/**
 * Maps a failed move to a message for the player, or null when none.
 * @param game - The game after the refusal, which leaves it unchanged.
 */
export const getMoveError = (
  result: PlayMoveResult,
  index: number,
  game: Pick<GameSnapshot, "vanishing" | "currentPlayer">,
): string | null => {
  switch (result.status) {
    case "rejected":
      if (
        result.reason === "already_selected" &&
        isOwnVanishingField(game, index)
      ) {
        return `Field ${index + 1} is taken until your move ends`;
      }
      return REJECTION_MESSAGES[result.reason]?.(index + 1) ?? null;
    case "error":
      return formatEngineError(result.error);
    default:
      return null;
  }
};
