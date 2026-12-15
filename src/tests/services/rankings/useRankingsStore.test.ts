import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRankingsStore } from "@/services/rankings";

import { makeRecord, memoryRankings } from "../../helpers/memoryRankings";

// The test setup gives the store the in-memory repository.
const CATEGORY = "five-in-row-7x7/master-v1";

beforeEach(() => {
  vi.restoreAllMocks();
  memoryRankings.reset({ lastName: "Ola", tables: { [CATEGORY]: [makeRecord(800)] } });
  useRankingsStore.getState().load();
});

describe("useRankingsStore", () => {
  it("loads the saved records", () => {
    expect(useRankingsStore.getState()).toMatchObject({
      lastName: "Ola",
      tables: { [CATEGORY]: [{ score: 800 }] },
    });
  });

  it("saves a record and returns its place", () => {
    const position = useRankingsStore.getState().addRecord(CATEGORY, makeRecord(900, { name: "Ela" }));

    expect(position).toBe(1);
    expect(memoryRankings.writes()).toBe(1);
    expect(useRankingsStore.getState()).toMatchObject({
      lastName: "Ela",
      tables: { [CATEGORY]: [{ score: 900 }, { score: 800 }] },
    });
  });

  it("keeps the record for this run when the file cannot be written", () => {
    vi.spyOn(memoryRankings.repository, "add").mockImplementation(() => {
      throw new Error("read-only");
    });

    const position = useRankingsStore.getState().addRecord(CATEGORY, makeRecord(500, { name: "Ela" }));

    expect(position).toBe(2);
    expect(useRankingsStore.getState()).toMatchObject({
      lastName: "Ela",
      tables: { [CATEGORY]: [{ score: 800 }, { score: 500 }] },
    });
  });

  it("clears the tables and keeps the last name", () => {
    useRankingsStore.getState().clear();

    expect(useRankingsStore.getState()).toMatchObject({ lastName: "Ola", tables: {} });
    expect(memoryRankings.saved().tables).toEqual({});
  });

  it("clears the tables for this run when the file cannot be written", () => {
    vi.spyOn(memoryRankings.repository, "clear").mockImplementation(() => {
      throw new Error("read-only");
    });

    useRankingsStore.getState().clear();

    expect(useRankingsStore.getState().tables).toEqual({});
  });
});
