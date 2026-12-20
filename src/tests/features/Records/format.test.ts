import { describe, expect, it } from "vitest";

import {
  editName,
  formatDate,
  formatSeconds,
  getRecordName,
  sanitizeName,
} from "@/features/Records/utils/format";
import { formatDuration } from "@/utils/formatDuration";

describe("formatDuration", () => {
  it.each([
    [0, "0:00"],
    [999, "0:00"],
    [54_000, "0:54"],
    [81_500, "1:21"],
    [3_599_999, "59:59"],
    [3_600_000, "1:00:00"],
    [3_723_000, "1:02:03"],
  ])("shows %i ms as %s", (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});

describe("formatSeconds", () => {
  it("shows one decimal", () => {
    expect(formatSeconds(6000)).toBe("6.0 s");
    expect(formatSeconds(1234)).toBe("1.2 s");
  });
});

describe("formatDate", () => {
  it("shows the local date", () => {
    const noon = new Date(2026, 11, 15, 12).toISOString();
    expect(formatDate(noon)).toBe("2026-12-15");
  });

  it("shows a dash for a date it cannot read", () => {
    expect(formatDate("yesterday")).toBe("—");
  });
});

describe("sanitizeName", () => {
  it("drops control and invisible characters, such as a pasted tab", () => {
    expect(sanitizeName("O\tl\u0007a\n​")).toBe("Ola");
  });

  it("keeps at most 12 characters, counting an emoji as one", () => {
    expect(sanitizeName("abcdefghijklmnop")).toBe("abcdefghijkl");
    expect(sanitizeName("🏆".repeat(14))).toBe("🏆".repeat(12));
  });
});

describe("editName", () => {
  it("accepts an edit up to 12 characters, without invisible ones", () => {
    expect(editName("Ol", "Ola\t")).toBe("Ola");
    expect(editName("abcdefghijk", "abcdefghijkl")).toBe("abcdefghijkl");
  });

  it("refuses an edit that would make the name longer than 12 characters", () => {
    expect(editName("abcdefghijkl", "abcdeXfghijkl")).toBe("abcdefghijkl");
  });
});

describe("getRecordName", () => {
  it("trims the name", () => {
    expect(getRecordName("  Ola ")).toBe("Ola");
  });

  it("saves an empty name as Player", () => {
    expect(getRecordName("   ")).toBe("Player");
    expect(getRecordName("\t")).toBe("Player");
  });
});
