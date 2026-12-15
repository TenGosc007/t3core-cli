import type { SettingsOption } from "./constants/settingsOptions";

import { useCallback } from "react";

import { NavList } from "@/components/NavList";

import { SettingsItem } from "./components/SettingsItem";
import { SETTINGS_OPTIONS } from "./constants/settingsOptions";
import { useSettingsInput } from "./hooks/useSettingsInput";

type Props = {
  /** Runs the option at an index. */
  onSelect: (index: number) => void;
  /** False while a question owns the keyboard. */
  isActive: boolean;
};

export const SettingsView = ({ onSelect, isActive }: Props) => {
  const { selectedIndex, settings, arrowNav } = useSettingsInput({
    onSelect,
    isActive,
  });

  const renderItem = useCallback(
    (option: SettingsOption, index: number) => (
      <SettingsItem
        option={option}
        selected={arrowNav && index === selectedIndex}
        settings={settings}
      />
    ),
    [arrowNav, selectedIndex, settings],
  );

  return (
    <NavList
      style={{ marginTop: 1 }}
      arrowNav={arrowNav}
      selectedIndex={selectedIndex}
      color="magenta"
      data={SETTINGS_OPTIONS}
      keyExtractor={(option) => option.id}
      renderItem={renderItem}
    />
  );
};
