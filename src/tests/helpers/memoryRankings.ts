import type { Rankings, RankingsRepository } from "@/services/rankings/RankingsRepository";
import type { RecordEntry } from "@/services/rankings/records";

import { getCurrentEntries, insertRecord, SCORE_VERSION } from "@/services/rankings/records";

/**
 * A records repository kept in memory. `src/tests/setup.ts` installs it for
 * every test, so no test reads or writes the user's `rankings.json`.
 */
let saved: Rankings = { lastName: "", tables: {} };
let writes = 0;

const repository: RankingsRepository = {
  load: () => saved,
  add: (category, entry) => {
    const { table, position } = insertRecord(getCurrentEntries(saved.tables[category]), entry);
    saved = { lastName: entry.name, tables: { ...saved.tables, [category]: table } };
    writes += 1;
    return { rankings: saved, position };
  },
  clear: () => {
    saved = { lastName: saved.lastName, tables: {} };
    writes += 1;
    return saved;
  },
};

/** An entry of the current score version, for seeding tables. */
export const makeRecord = (score: number, overrides: Partial<RecordEntry> = {}): RecordEntry => ({
  name: `Player ${score}`,
  score,
  scoreVersion: SCORE_VERSION,
  moves: 5,
  playerTimeMs: 10_000,
  gameTimeMs: 20_000,
  date: "2026-01-01T12:00:00.000Z",
  ...overrides,
});

export const memoryRankings = {
  repository,
  /** Replaces the saved records, as if the file held them. */
  reset: (rankings: Rankings = { lastName: "", tables: {} }) => {
    saved = rankings;
    writes = 0;
  },
  saved: () => saved,
  writes: () => writes,
};
