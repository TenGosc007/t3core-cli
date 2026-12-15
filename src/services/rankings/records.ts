/** Places in each records table. */
export const MAX_RECORDS = 10;

/**
 * Version of the score formula in `features/Records/utils/score.ts`. A new
 * formula raises it: older entries stay in the file but no longer appear or
 * count.
 */
export const SCORE_VERSION = 1;

/** One saved result in a records table. */
export type RecordEntry = {
  readonly name: string;
  readonly score: number;
  readonly scoreVersion: number;
  /** The user's moves in the game. */
  readonly moves: number;
  readonly playerTimeMs: number;
  readonly gameTimeMs: number;
  /** When the result was saved, as an ISO 8601 date and time. */
  readonly date: string;
};

/** A table's entries that use the current score formula, best first. */
export const getCurrentEntries = (
  entries: readonly RecordEntry[] | undefined,
): readonly RecordEntry[] =>
  (entries ?? []).filter((entry) => entry.scoreVersion === SCORE_VERSION);

/**
 * The place (1–10) a new score would take, or null when it does not make the
 * table. A score must be strictly higher than an entry to pass it, so an
 * equal score lands below the older one, and a score equal to the 10th place
 * does not make a full table. An empty place is open to any score.
 */
export const getRecordPosition = (
  table: readonly RecordEntry[],
  score: number,
): number | null => {
  const position = table.filter((entry) => entry.score >= score).length + 1;
  return position <= MAX_RECORDS ? position : null;
};

/**
 * Places an entry in a table of current entries, below every entry with an
 * equal or higher score, and keeps the best 10. `position` is the entry's
 * place, or null when it did not make the table.
 */
export const insertRecord = (
  table: readonly RecordEntry[],
  entry: RecordEntry,
): { table: readonly RecordEntry[]; position: number | null } => {
  const position = getRecordPosition(table, entry.score);
  if (position === null) return { table, position };
  const next = [...table];
  next.splice(position - 1, 0, entry);
  return { table: next.slice(0, MAX_RECORDS), position };
};
