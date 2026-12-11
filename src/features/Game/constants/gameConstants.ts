import type { PlayerSymbol } from "../engine/types";

export const BOARD_LENGTH = 9;
export const INITIAL_BOARD_POSITION = 4;
export const BOARD_SIZE = 3;
/** Cursor value when no cell is highlighted. */
export const NO_SELECTION = -1;

/**
 * Built-in AI moves usually finish within a frame. Showing the thinking
 * indicator only after this delay keeps it from flickering on every move.
 */
export const AI_THINKING_INDICATOR_DELAY_MS = 200;

export const INTERACTION_KEYS = {
  INFO: "i",
  HISTORY: "h",
} as const;
// export type InteractionKey =
//   (typeof INTERACTION_KEYS)[keyof typeof INTERACTION_KEYS];

export const SYMBOL_COLORS: Record<PlayerSymbol, "green" | "red"> = {
  O: "green",
  X: "red",
};
