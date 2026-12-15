import { useInput } from "ink";

import { handleForfeitInput } from "./handleForfeitInput";

type Props = {
  /** A ranked game is running; otherwise `q` and `Esc` simply go back. */
  isActive: boolean;
  /** The question is open; kept in the game UI state, so a restart closes it. */
  confirming: boolean;
  setConfirming: (confirming: boolean) => void;
  onForfeit: () => void;
};

/**
 * A ranked game cannot pause, so leaving it gives it up: `q` or `Esc` asks
 * first. Returns whether the question is shown.
 */
export const useForfeitConfirm = ({
  isActive,
  confirming,
  setConfirming,
  onForfeit,
}: Props): boolean => {
  const isConfirming = isActive && confirming;

  useInput(
    (input, key) => {
      const result = handleForfeitInput(input, key, isConfirming);
      if (result.type === "ask") setConfirming(true);
      else if (result.type === "cancel") setConfirming(false);
      else if (result.type === "forfeit") onForfeit();
    },
    { isActive },
  );

  return isConfirming;
};
