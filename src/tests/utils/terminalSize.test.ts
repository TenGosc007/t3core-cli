import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";

import { terminalColumns, terminalRows } from "@/utils/terminalSize";

describe("terminalSize", () => {
  it("reads the size a terminal stream reports", () => {
    const stream = { columns: 120, rows: 40 };
    expect(terminalColumns(stream)).toBe(120);
    expect(terminalRows(stream)).toBe(40);
  });

  it("gives undefined for a stream that is not a terminal", () => {
    const stream = new PassThrough();
    expect(terminalColumns(stream)).toBeUndefined();
    expect(terminalRows(stream)).toBeUndefined();
  });

  it("gives undefined for a size of 0 or one that is not a number", () => {
    expect(terminalColumns({ columns: 0 })).toBeUndefined();
    expect(terminalRows({ rows: undefined })).toBeUndefined();
    expect(terminalRows({ rows: "40" })).toBeUndefined();
  });
});
