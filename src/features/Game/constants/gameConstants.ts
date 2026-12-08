import type { PlayerSymbol } from "../engine/types";

export const BOARD_LENGTH = 9;
export const INITIAL_BOARD_POSITION = 4;
export const BOARD_SIZE = 3;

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
