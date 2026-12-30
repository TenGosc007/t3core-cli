import { describe, expect, it } from "vitest";

import { cleanCodeInput, submitCode } from "@/features/Online/utils/codeInput";

const CODE = "ABCDEFGHJKMNPQRS";
const FORMATTED = "ABCD-EFGH-JKMN-PQRS";

describe("cleanCodeInput", () => {
  it.each([
    ["a typed code", "abcd-efgh", "ABCD-EFGH"],
    ["a pasted line", `${FORMATTED}\r\n`, FORMATTED],
    ["the whole invitation", `npx t3core-cli --join ${FORMATTED}`, FORMATTED],
    ["control sequences", "\u001b[2JAB", "2JAB"],
  ])("keeps the code of %s", (_, input, expected) => {
    expect(cleanCodeInput(input)).toBe(expected);
  });

  it("limits the length, so the prompt keeps its line", () => {
    expect(cleanCodeInput("A".repeat(500)).length).toBe(32);
  });
});

describe("submitCode", () => {
  it("accepts a code in any form", () => {
    expect(submitCode(FORMATTED.toLowerCase())).toEqual({ code: CODE, error: null });
  });

  it("explains what is wrong", () => {
    expect(submitCode(" ").error).toBe("Enter the room code");
    expect(submitCode("ABC").error).toContain("16 characters");
  });
});
