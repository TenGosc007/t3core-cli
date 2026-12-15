import { describe, expect, it } from "vitest";

import {
  getCurrentEntries,
  getRecordPosition,
  insertRecord,
  MAX_RECORDS,
  SCORE_VERSION,
} from "@/services/rankings/records";

import { makeRecord } from "../../helpers/memoryRankings";

/** A full table scoring 1000, 900, … 100. */
const fullTable = () =>
  Array.from({ length: MAX_RECORDS }, (_, i) => makeRecord(1000 - i * 100));

describe("getRecordPosition", () => {
  it("opens the first place of an empty table to any score", () => {
    expect(getRecordPosition([], 1)).toBe(1);
  });

  it("takes an empty place below every saved score", () => {
    expect(getRecordPosition([makeRecord(500)], 100)).toBe(2);
  });

  it("passes only strictly lower scores", () => {
    const table = [makeRecord(900), makeRecord(500), makeRecord(300)];
    expect(getRecordPosition(table, 600)).toBe(2);
    // Equal to the second: the older entry stays above.
    expect(getRecordPosition(table, 500)).toBe(3);
  });

  it("does not make a full table with a score equal to the 10th", () => {
    expect(getRecordPosition(fullTable(), 100)).toBeNull();
    expect(getRecordPosition(fullTable(), 99)).toBeNull();
    expect(getRecordPosition(fullTable(), 101)).toBe(MAX_RECORDS);
  });
});

describe("insertRecord", () => {
  it("places an equal score below the older entry", () => {
    const older = makeRecord(500, { name: "Older" });
    const newer = makeRecord(500, { name: "Newer" });

    const { table, position } = insertRecord([older], newer);

    expect(position).toBe(2);
    expect(table.map((entry) => entry.name)).toEqual(["Older", "Newer"]);
  });

  it("keeps the best 10", () => {
    const { table, position } = insertRecord(fullTable(), makeRecord(950));

    expect(position).toBe(2);
    expect(table).toHaveLength(MAX_RECORDS);
    expect(table.at(-1)?.score).toBe(200);
  });

  it("leaves the table unchanged when the score does not make it", () => {
    const before = fullTable();
    expect(insertRecord(before, makeRecord(100))).toEqual({ table: before, position: null });
  });
});

describe("getCurrentEntries", () => {
  it("hides entries of another score version", () => {
    const current = makeRecord(400);
    const older = makeRecord(900, { scoreVersion: SCORE_VERSION - 1 });

    expect(getCurrentEntries([older, current])).toEqual([current]);
    expect(getCurrentEntries(undefined)).toEqual([]);
  });
});
