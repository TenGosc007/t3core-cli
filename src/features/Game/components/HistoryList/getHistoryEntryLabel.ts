import type { HistoryEntry } from "../../engine/gameEngine";

export const getHistoryEntryLabel = (
  entry: HistoryEntry,
  isCurrent: boolean,
): string => {
  const label = entry.ply === 0 ? "Start" : `Move ${entry.ply}`;
  return isCurrent ? `${label} (current)` : label;
};
