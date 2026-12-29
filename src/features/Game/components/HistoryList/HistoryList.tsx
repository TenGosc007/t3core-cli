import type { HistoryEntry } from "../../engine/gameEngine";

import { Box, Text } from "ink";

import { NavList } from "@/components/NavList";
import { useSettingsArrowNav } from "@/services/settings";

import { getHistoryEntryLabel } from "./getHistoryEntryLabel";
import { getHiddenEntriesText, getHistoryWindow } from "./getHistoryWindow";

type Props = {
  entries: readonly HistoryEntry[];
  selectedIndex?: number;
};

/** The positions the game can return to; a long list shows a part of them. */
export const HistoryList = ({ entries, selectedIndex = 0 }: Props) => {
  const arrowNav = useSettingsArrowNav();
  const lastIndex = entries.length - 1;
  const { start, end } = getHistoryWindow(entries.length, selectedIndex);
  const isScrolling = end - start < entries.length;

  return (
    <Box flexDirection="column" marginLeft={-2}>
      {isScrolling && (
        <Text dimColor>
          {getHiddenEntriesText("↑", 0, start - 1, arrowNav)}
        </Text>
      )}
      <NavList
        data={entries.slice(start, end)}
        keyExtractor={(entry) => entry.ply}
        arrowNav={arrowNav}
        selectedIndex={selectedIndex - start}
        numberOffset={start}
        renderItem={(entry, index) => (
          <Text>{getHistoryEntryLabel(entry, start + index === lastIndex)}</Text>
        )}
      />
      {isScrolling && (
        <Text dimColor>
          {getHiddenEntriesText("↓", end, lastIndex, arrowNav)}
        </Text>
      )}
    </Box>
  );
};
