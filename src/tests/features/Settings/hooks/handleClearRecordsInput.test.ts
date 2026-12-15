import { describe, expect, it } from "vitest";

import { handleClearRecordsInput } from "@/features/Settings/hooks/useClearRecordsConfirm/handleClearRecordsInput";

const NO_KEY = { escape: false };

describe("handleClearRecordsInput", () => {
  it.each(["y", "Y"])("clears on %s", (input) => {
    expect(handleClearRecordsInput(input, NO_KEY)).toBe("clear");
  });

  it.each(["n", "N"])("cancels on %s", (input) => {
    expect(handleClearRecordsInput(input, NO_KEY)).toBe("cancel");
  });

  it("cancels on Esc", () => {
    expect(handleClearRecordsInput("", { escape: true })).toBe("cancel");
  });

  it.each(["q", "1", " "])("ignores %j", (input) => {
    expect(handleClearRecordsInput(input, NO_KEY)).toBe("noop");
  });
});
