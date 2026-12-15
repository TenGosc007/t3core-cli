import type { RecordEntry } from "./records";

import path from "node:path";

import {
  backUpFile,
  currentEnvironment,
  getConfigFolder,
  readJsonFile,
  type StorageEnvironment,
  writeJsonFile,
} from "@/services/storage/jsonFile";
import * as z from "@/utils/zod";

import { getCurrentEntries, insertRecord, SCORE_VERSION } from "./records";

/** Saved records: the last name entered and a table per category. */
export type Rankings = {
  readonly lastName: string;
  /** Entries per category, best first; entries of older score versions too. */
  readonly tables: Readonly<Record<string, readonly RecordEntry[]>>;
};

export type RankingsRepository = {
  load: () => Rankings;
  /**
   * Saves an entry in a category and remembers its name for the next prompt.
   * Reads the file again first, so a result saved in another terminal in the
   * meantime is kept. `position` is the entry's place after that read, or
   * null when it no longer made the table.
   */
  add: (
    category: string,
    entry: RecordEntry,
  ) => { rankings: Rankings; position: number | null };
  /**
   * Empties every table and keeps the last name. Throws for a file of a
   * newer version, which it leaves as it is.
   */
  clear: () => Rankings;
};

export const EMPTY_RANKINGS: Rankings = { lastName: "", tables: {} };

const SCHEMA_VERSION = 1;

// Loose objects keep fields that a newer version adds when the file is
// written again.
const entrySchema = z.looseObject({
  name: z.string(),
  score: z.number(),
  scoreVersion: z.number(),
  moves: z.number(),
  playerTimeMs: z.number(),
  gameTimeMs: z.number(),
  date: z.string(),
});

const fileSchema = z.looseObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  lastName: z.string(),
  tables: z.record(z.string(), z.array(entrySchema)),
});

const newerFileSchema = z.looseObject({
  schemaVersion: z.number().check(z.gt(SCHEMA_VERSION)),
});

/**
 * What the records file holds:
 * - `missing`: nothing saved yet;
 * - `valid`: records this version can read and write;
 * - `newer`: records of a newer version, never shown or replaced here;
 * - `damaged`: not valid JSON or not a records file; it is backed up before
 *   the first write replaces it.
 */
type SavedRankings =
  | { status: "missing" | "newer" | "damaged" }
  | { status: "valid"; data: z.infer<typeof fileSchema> };

const readRankings = (file: string): SavedRankings => {
  const contents = readJsonFile(file);
  if (contents.status === "missing") return { status: "missing" };
  if (contents.status === "unreadable") return { status: "damaged" };
  const parsed = fileSchema.safeParse(contents.data);
  if (parsed.success) return { status: "valid", data: parsed.data };
  return newerFileSchema.safeParse(contents.data).success
    ? { status: "newer" }
    : { status: "damaged" };
};

const toRankings = (saved: SavedRankings): Rankings =>
  saved.status === "valid"
    ? { lastName: saved.data.lastName, tables: saved.data.tables }
    : EMPTY_RANKINGS;

// Inserts among the entries of the current score version; entries of other
// versions stay in the file after them.
const addEntry = (
  entries: readonly RecordEntry[] | undefined,
  entry: RecordEntry,
) => {
  const { table, position } = insertRecord(getCurrentEntries(entries), entry);
  const others = (entries ?? []).filter(
    (saved) => saved.scoreVersion !== SCORE_VERSION,
  );
  return { entries: [...table, ...others], position };
};

/**
 * Reads and writes `rankings.json`, next to the settings file. A file
 * written by a newer version is left as it is: `add` and `clear` throw, and
 * the store changes the records for the current run only.
 */
export const createRankingsRepository = (
  environment: StorageEnvironment = currentEnvironment(),
): RankingsRepository => {
  const file = path.join(getConfigFolder(environment), "rankings.json");

  return {
    load: () => toRankings(readRankings(file)),
    add: (category, entry) => {
      const saved = readRankings(file);
      if (saved.status === "newer") {
        throw new Error("rankings.json was written by a newer version");
      }
      if (saved.status === "damaged") backUpFile(file);
      const rankings = toRankings(saved);
      const { entries, position } = addEntry(rankings.tables[category], entry);
      const next: Rankings = {
        lastName: entry.name,
        tables: { ...rankings.tables, [category]: entries },
      };
      const kept = saved.status === "valid" ? saved.data : {};
      writeJsonFile(file, { ...kept, schemaVersion: SCHEMA_VERSION, ...next });
      return { rankings: next, position };
    },
    clear: () => {
      const saved = readRankings(file);
      if (saved.status === "newer") {
        throw new Error("rankings.json was written by a newer version");
      }
      if (saved.status === "missing") return EMPTY_RANKINGS;
      if (saved.status === "damaged") backUpFile(file);
      const next: Rankings = { lastName: toRankings(saved).lastName, tables: {} };
      const kept = saved.status === "valid" ? saved.data : {};
      writeJsonFile(file, { ...kept, schemaVersion: SCHEMA_VERSION, ...next });
      return next;
    },
  };
};
