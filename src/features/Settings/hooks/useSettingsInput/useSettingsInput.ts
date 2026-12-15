import { useInput } from "ink";
import { useState } from "react";

import {
  useSettingsArrowNav,
  useSettingsShowHistory,
  useSettingsStore,
} from "@/services/settings/useSettingsStore";
import { handleArrowNavInput, wrapIndex } from "@/utils/arrowNav";

import { SETTINGS_OPTIONS } from "../../constants/settingsOptions";

type Props = {
  /** Runs the option at an index, as `useSettingsToggleOption` returns. */
  onSelect: (index: number) => void;
  /** False while a question owns the keyboard. */
  isActive: boolean;
};

export const useSettingsInput = ({ onSelect, isActive }: Props) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const beep = useSettingsStore((s) => s.beep);
  const arrowNav = useSettingsArrowNav();
  const showHistory = useSettingsShowHistory();
  const settings = { beep, arrowNav, showHistory };

  useInput(
    (_, key) => {
      const result = handleArrowNavInput(key, arrowNav);
      if (result.type === "navigate") {
        setSelectedIndex((prev) =>
          wrapIndex(prev, SETTINGS_OPTIONS.length, result.direction),
        );
      } else if (result.type === "select") {
        onSelect(selectedIndex);
      }
    },
    { isActive },
  );

  return {
    selectedIndex,
    settings,
    arrowNav,
  };
};
