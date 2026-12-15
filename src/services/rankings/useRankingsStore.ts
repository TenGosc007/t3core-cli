import type { RecordEntry } from "./records";

import { create } from "zustand";

import {
  createRankingsRepository,
  EMPTY_RANKINGS,
  type Rankings,
  type RankingsRepository,
} from "./RankingsRepository";
import { getCurrentEntries, insertRecord } from "./records";

type RankingsStore = Rankings & {
  /**
   * The category of the ranked game chosen last in this run, which the
   * Records screen opens first; not saved.
   */
  lastCategory: string | null;
  setLastCategory: (category: string) => void;
  load: () => void;
  /**
   * Saves a result and returns its place in the table (1–10), or null when
   * it no longer made the table. When the file cannot be written, the
   * result is kept for this session only.
   */
  addRecord: (category: string, entry: RecordEntry) => number | null;
  /**
   * Empties every table and keeps the last name. When the file cannot be
   * written, the tables are empty for this session only.
   */
  clear: () => void;
};

const createRankingsStore = (
  repository: RankingsRepository = createRankingsRepository(),
) =>
  create<RankingsStore>((set, get) => ({
    ...EMPTY_RANKINGS,
    lastCategory: null,

    setLastCategory: (category) => {
      set({ lastCategory: category });
    },

    load: () => {
      set(repository.load());
    },

    addRecord: (category, entry) => {
      try {
        const { rankings, position } = repository.add(category, entry);
        set(rankings);
        return position;
      } catch {
        const { table, position } = insertRecord(
          getCurrentEntries(get().tables[category]),
          entry,
        );
        set((state) => ({
          lastName: entry.name,
          tables: { ...state.tables, [category]: table },
        }));
        return position;
      }
    },

    clear: () => {
      try {
        set(repository.clear());
      } catch {
        set({ tables: {} });
      }
    },
  }));

export const useRankingsStore = createRankingsStore();
