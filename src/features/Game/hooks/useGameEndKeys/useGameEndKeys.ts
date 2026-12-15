import type { InteractionKey } from "../../constants/gameConstants";

import { useInput } from "ink";

import { getGameEndKey } from "./getGameEndKey";

type Props = {
  /**
   * True with typed input once the game has ended, while history and the
   * ranked name prompt are closed. With arrow keys `useArrowNavInput` reads
   * `h` and `i` itself, and both would toggle.
   */
  isActive: boolean;
  onKey: (key: InteractionKey) => void;
};

/**
 * `h` and `i` as single keys after a game with typed input. The footer's
 * text input, which takes them during the game, is gone once it ends.
 */
export const useGameEndKeys = ({ isActive, onKey }: Props) => {
  useInput(
    (input) => {
      const key = getGameEndKey(input);
      if (key !== null) onKey(key);
    },
    { isActive },
  );
};
