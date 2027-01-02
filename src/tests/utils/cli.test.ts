import { afterEach, describe, expect, it, vi } from "vitest";

import packageJson from "package.json";

const originalArgv = process.argv;

/** Loads the CLI module as the installed command does at startup with `args`. */
const loadCli = async (args: string[]) => {
  process.argv = ["node", "t3core-cli", ...args];
  vi.resetModules();
  return import("@/utils/cli");
};

const getCliFlagsFor = async (args: string[]) =>
  (await loadCli(args)).getCliFlags();

const NO_FLAGS = {
  sound: undefined,
  arrowNav: undefined,
  showHistory: undefined,
  mobile: undefined,
};

afterEach(() => {
  process.argv = originalArgv;
});

describe("getCliFlags", () => {
  it("leaves omitted flags undefined so saved settings apply", async () => {
    expect(await getCliFlagsFor([])).toEqual(NO_FLAGS);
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

  it.each([
    [["--sound"], true],
    [["--sound=true"], true],
    [["--sound=false"], false],
    [["--sound", "true"], true],
    [["--sound", "false"], false],
    [["--no-sound"], false],
    // Like the previous parser, only "true" enables a flag given a value.
    [["--sound=yes"], false],
    [["--sound="], false],
    [["--sound", "--sound=false"], false],
    [["--sound=false", "--sound"], true],
    [["--sound", "loud"], true],
  ])("reads %j as sound %s", async (args, sound) => {
    expect(await getCliFlagsFor(args)).toEqual({ ...NO_FLAGS, sound });
  });

  it("accepts dashed flag names", async () => {
    expect(
      await getCliFlagsFor(["--arrow-nav=false", "--show-history"]),
    ).toEqual({ ...NO_FLAGS, arrowNav: false, showHistory: true });
  });

  it("ignores unknown flags, positional arguments and arguments after --", async () => {
    expect(
      await getCliFlagsFor(["--unknown", "--foo=bar", "-s", "game", "--", "--mobile"]),
    ).toEqual(NO_FLAGS);
  });
});

describe("getInitialScreen", () => {
  it.each([
    [[], "/"],
    [["--screen=settings"], "/settings"],
    [["--screen", "settings"], "/settings"],
    [["--screen=game-mode"], "/game-mode"],
    [["--screen"], "/"],
    [["--screen="], "/"],
    [["--screen=unknown"], "/"],
    [["--screen=about", "--screen=settings"], "/settings"],
  ])("opens %j on %s", async (args, route) => {
    expect((await loadCli(args)).getInitialScreen()).toBe(route);
  });

  it("does not take the next flag as the screen", async () => {
    const cli = await loadCli(["--screen", "--mobile"]);
    expect(cli.getInitialScreen()).toBe("/");
    expect(cli.getCliFlags().mobile).toBe(true);
  });
});

describe("getInfoOutput", () => {
  it("prints the version for --version", async () => {
    expect((await loadCli(["--version"])).getInfoOutput()).toBe(
      packageJson.version,
    );
  });

  it("prints the description and usage for --help", async () => {
    const output = (await loadCli(["--help"])).getInfoOutput();
    expect(output).toMatch(new RegExp(`^\\n  ${packageJson.description}\\n\\n  Usage\\n    \\$ t3core-cli\\n`));
    for (const flag of ["--screen", "--sound", "--arrowNav", "--showHistory", "--mobile"]) {
      expect(output).toContain(flag);
    }
  });

  it.each([[[]], [["--help", "--mobile"]], [["--mobile", "--version"]], [["--help=true"]]])(
    "starts the game for %j",
    async (args) => {
      expect((await loadCli(args)).getInfoOutput()).toBeNull();
    },
  );
});

describe("online flags", () => {
  const CODE = "ABCDEFGH";

  it.each([
    [["--join", "ABCD-EFGH"], CODE],
    [["--join=abcd-efgh"], CODE],
    [["--join=abcd-efgh-jkmn-pqrs"], "ABCDEFGHJKMNPQRS"],
  ])("reads the room code from %j", async (args, code) => {
    const cli = await loadCli(args);
    expect(cli.getJoinCode()).toBe(code);
    expect(cli.getArgsError()).toBeNull();
  });

  it("reads the broker address", async () => {
    const cli = await loadCli(["--broker", "wss://broker.example/mqtt"]);
    expect(cli.getBrokerUrl()).toBe("wss://broker.example/mqtt");
    expect(cli.getArgsError()).toBeNull();
  });

  it("changes nothing when both are missing", async () => {
    const cli = await loadCli([]);
    expect(cli.getJoinCode()).toBeNull();
    expect(cli.getBrokerUrl()).toBeNull();
    expect(cli.getArgsError()).toBeNull();
  });

  it.each([
    [["--join=my-secrets"], "--join needs"],
    [["--join="], "--join needs"],
    [["--broker=mqtt://me:my-secret@broker.example"], "--broker needs"],
  ])("refuses %j without repeating the value", async (args, message) => {
    const error = (await loadCli(args)).getArgsError();
    expect(error).toContain(message);
    expect(error).not.toContain("my-secret");
  });
});
