import type { HistoryEntry } from "../../engine/gameEngine";

import { Text } from "ink";

import { NavList } from "@/components/NavList";
import { useSettingsArrowNav } from "@/services/settings";

import { getHistoryEntryLabel } from "./getHistoryEntryLabel";

type Props = {
  entries: readonly HistoryEntry[];
  selectedIndex?: number;
};

export const HistoryList = ({ entries, selectedIndex = 0 }: Props) => {
  const arrowNav = useSettingsArrowNav();
  const lastIndex = entries.length - 1;

  return (
    <NavList
      style={{ marginLeft: -2 }}
      data={entries}
      keyExtractor={(entry) => entry.ply}
      arrowNav={arrowNav}
      selectedIndex={selectedIndex}
      numberOffset={0}
      renderItem={(entry, index) => (
        <Text>{getHistoryEntryLabel(entry, index === lastIndex)}</Text>
      )}
    />
  );
};
