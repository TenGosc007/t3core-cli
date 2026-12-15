import { useMemo } from "react";

import { getCurrentEntries, useRankingsStore } from "@/services/rankings";

/**
 * The shown entries of a records table, best first; the same array until the
 * table changes. Null shows no table.
 */
export const useRecordEntries = (category: string | null) => {
  const saved = useRankingsStore((state) =>
    category === null ? undefined : state.tables[category],
  );
  return useMemo(() => getCurrentEntries(saved), [saved]);
};
