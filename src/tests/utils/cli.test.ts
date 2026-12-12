import { afterEach, describe, expect, it, vi } from "vitest";

const originalArgv = process.argv;

/** Parses `args` the way the installed command does at startup. */
const getCliFlagsFor = async (args: string[]) => {
  process.argv = ["node", "t3core-cli", ...args];
  vi.resetModules();
  const { getCliFlags } = await import("@/utils/cli");
  return getCliFlags();
};

describe("getCliFlags", () => {
  afterEach(() => {
    process.argv = originalArgv;
  });

  it("leaves omitted flags undefined so saved settings apply", async () => {
    expect(await getCliFlagsFor([])).toEqual({
      sound: undefined,
      arrowNav: undefined,
      showHistory: undefined,
      mobile: undefined,
    });
  });

  it("returns the values of the given flags", async () => {
    expect(
      await getCliFlagsFor([
        "--sound=false",
        "--arrowNav=true",
        "--showHistory",
        "--mobile",
      ]),
    ).toEqual({
      sound: false,
      arrowNav: true,
      showHistory: true,
      mobile: true,
    });
  });
});
