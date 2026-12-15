import type * as Repository from "@/services/rankings/RankingsRepository";

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SCORE_VERSION } from "@/services/rankings/records";

import { makeRecord } from "../../helpers/memoryRankings";

// The test setup replaces the repository with one in memory; test the real one.
const { createRankingsRepository } = await vi.importActual<typeof Repository>(
  "@/services/rankings/RankingsRepository",
);

// Every test uses its own home folder, never the user's records file.
let homedir: string;
const linux = () => ({ platform: "linux" as const, env: {}, homedir });
const rankingsFile = () => path.join(homedir, ".config", "t3core-cli-nodejs", "rankings.json");
const CATEGORY = "five-in-row-7x7/master-v1";

const writeSaved = (contents: string) => {
  mkdirSync(path.dirname(rankingsFile()), { recursive: true });
  writeFileSync(rankingsFile(), contents);
};

const readSaved = (): unknown => JSON.parse(readFileSync(rankingsFile(), "utf8"));

beforeEach(() => {
  homedir = mkdtempSync(path.join(tmpdir(), "t3core-cli-rankings-"));
});

afterEach(() => {
  rmSync(homedir, { recursive: true, force: true });
});

describe("RankingsRepository", () => {
  it("loads no records when nothing is saved", () => {
    expect(createRankingsRepository(linux()).load()).toEqual({ lastName: "", tables: {} });
  });

  it("saves next to the settings file, with the name for the next prompt", () => {
    const entry = makeRecord(437, { name: "Olek" });

    const { position } = createRankingsRepository(linux()).add(CATEGORY, entry);

    expect(position).toBe(1);
    expect(readSaved()).toEqual({
      schemaVersion: 1,
      lastName: "Olek",
      tables: { [CATEGORY]: [entry] },
    });
    expect(createRankingsRepository(linux()).load()).toEqual({
      lastName: "Olek",
      tables: { [CATEGORY]: [entry] },
    });
  });

  it("reads the file again before writing, so another terminal's record stays", () => {
    const first = createRankingsRepository(linux());
    const second = createRankingsRepository(linux());
    first.load();
    second.load();

    first.add(CATEGORY, makeRecord(300, { name: "First" }));
    const { rankings, position } = second.add(CATEGORY, makeRecord(500, { name: "Second" }));

    expect(position).toBe(1);
    expect(rankings.tables[CATEGORY]?.map((entry) => entry.name)).toEqual(["Second", "First"]);
  });

  it("keeps entries of another score version after the current ones", () => {
    const older = makeRecord(900, { scoreVersion: SCORE_VERSION + 1 });
    writeSaved(JSON.stringify({ schemaVersion: 1, lastName: "", tables: { [CATEGORY]: [older] } }));
    const entry = makeRecord(100);

    const { position, rankings } = createRankingsRepository(linux()).add(CATEGORY, entry);

    expect(position).toBe(1);
    expect(rankings.tables[CATEGORY]).toEqual([entry, older]);
  });

  it.each([
    ["not JSON", "{ broken"],
    ["not a records file", JSON.stringify({ schemaVersion: 1, tables: [] })],
  ])("backs up a file that is %s before replacing it", (_, contents) => {
    writeSaved(contents);
    const repository = createRankingsRepository(linux());

    expect(repository.load()).toEqual({ lastName: "", tables: {} });
    expect(existsSync(`${rankingsFile()}.bak`)).toBe(false);

    repository.add(CATEGORY, makeRecord(200));

    expect(readFileSync(`${rankingsFile()}.bak`, "utf8")).toBe(contents);
    expect(readSaved()).toMatchObject({ tables: { [CATEGORY]: [{ score: 200 }] } });
  });

  it("keeps fields it does not know when it writes the file again", () => {
    const saved = { ...makeRecord(500), replay: "abc" };
    writeSaved(
      JSON.stringify({ schemaVersion: 1, lastName: "", theme: "dark", tables: { [CATEGORY]: [saved] } }),
    );

    createRankingsRepository(linux()).add(CATEGORY, makeRecord(100));

    expect(readSaved()).toMatchObject({
      theme: "dark",
      tables: { [CATEGORY]: [{ score: 500, replay: "abc" }, { score: 100 }] },
    });
  });

  it("neither shows nor replaces records of a newer version", () => {
    const newer = JSON.stringify({ schemaVersion: 2, players: {} });
    writeSaved(newer);
    const repository = createRankingsRepository(linux());

    expect(repository.load()).toEqual({ lastName: "", tables: {} });
    expect(() => repository.add(CATEGORY, makeRecord(100))).toThrow("newer version");
    expect(readFileSync(rankingsFile(), "utf8")).toBe(newer);
    expect(existsSync(`${rankingsFile()}.bak`)).toBe(false);
  });

  it("clears every table and keeps the last name and unknown fields", () => {
    writeSaved(
      JSON.stringify({
        schemaVersion: 1,
        lastName: "Ola",
        theme: "dark",
        tables: { [CATEGORY]: [makeRecord(500)], "gomoku-15x15/master-v1": [makeRecord(300)] },
      }),
    );

    expect(createRankingsRepository(linux()).clear()).toEqual({ lastName: "Ola", tables: {} });
    expect(readSaved()).toEqual({ schemaVersion: 1, lastName: "Ola", theme: "dark", tables: {} });
  });

  it("creates no file when clearing with nothing saved", () => {
    createRankingsRepository(linux()).clear();
    expect(existsSync(rankingsFile())).toBe(false);
  });

  it("leaves records of a newer version when clearing", () => {
    const newer = JSON.stringify({ schemaVersion: 2 });
    writeSaved(newer);

    expect(() => createRankingsRepository(linux()).clear()).toThrow("newer version");
    expect(readFileSync(rankingsFile(), "utf8")).toBe(newer);
  });
});
