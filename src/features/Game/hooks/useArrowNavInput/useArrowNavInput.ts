import type { UIState } from "../../reducers/gameReducer";
import type { GameCommands } from "../useGameViewModel/types";

import { useInput } from "ink";

import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { handleArrowNavInput } from "./handleArrowNavInput";

type Props = {
  ui: UIState;
  commands: GameCommands;
  isBoardActive: boolean;
  /** False while a question owns the keyboard, such as giving up. */
  isActive?: boolean;
};

export const useArrowNavInput = ({
  ui,
  commands,
  isBoardActive,
  isActive = true,
}: Props) => {
  const arrowNav = useSettingsStore((s) => s.arrowNav);

  useInput(
    (input, key) => {
      if (arrowNav) {
        handleArrowNavInput(input, key, ui, commands, isBoardActive);
      }
    },
    { isActive },
  );
};
