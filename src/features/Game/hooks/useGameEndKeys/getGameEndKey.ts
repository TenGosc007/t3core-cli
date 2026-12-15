import type { InteractionKey } from "../../constants/gameConstants";

import { INTERACTION_KEYS } from "../../constants/gameConstants";

const KEYS: readonly string[] = Object.values(INTERACTION_KEYS);

const isInteractionKey = (input: string): input is InteractionKey =>
  KEYS.includes(input);

/** `h` or `i` pressed after the game, or null for any other key. */
export const getGameEndKey = (input: string): InteractionKey | null =>
  isInteractionKey(input) ? input : null;
