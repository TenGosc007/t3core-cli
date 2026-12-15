import { useCallback } from "react";

import { useNavigate } from "@/navigation";
import { useSettingsStore } from "@/services/settings";

import { SETTINGS_OPTIONS } from "../../constants/settingsOptions";
import { handleSettingsOption } from "./handleSettingsOption";

/**
 * Runs the settings option at an index.
 *
 * @param onClearRecords - Runs for "Clear records", to ask before clearing.
 */
export const useSettingsToggleOption = (onClearRecords: () => void) => {
  const beep = useSettingsStore((s) => s.beep);
  const arrowNav = useSettingsStore((s) => s.arrowNav);
  const showHistory = useSettingsStore((s) => s.showHistory);
  const navigate = useNavigate();
  const toggle = useSettingsStore((s) => s.toggle);
  const reset = useSettingsStore((s) => s.reset);
  const toggleOption = useCallback(
    (index: number) =>
      handleSettingsOption(SETTINGS_OPTIONS[index], { beep, arrowNav, showHistory }, {
        toggle,
        reset,
        askClearRecords: onClearRecords,
        navigate,
      }),
    [beep, arrowNav, showHistory, toggle, reset, onClearRecords, navigate],
  );

  return { toggleOption };
};
