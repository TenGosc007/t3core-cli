import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, expect, test, vi } from "vitest";

import { ROUTES } from "@/navigation";

// Vitest runs from the repository root, next to vitest.config.mts.
const read = (file: string) =>
  readFileSync(path.join(process.cwd(), file), "utf8");
const readme = read("README.md");
const optionsGuide = read("docs/command-line-options.md");

const originalArgv = process.argv;

afterEach(() => {
  process.argv = originalArgv;
});

/** Loads the CLI module as the installed command does at startup with `args`. */
const loadCli = async (args: string[]) => {
  process.argv = ["node", "t3core-cli", ...args];
  vi.resetModules();
  return import("@/utils/cli");
};

/** Every flag the parser reads: the boolean flags and those with a text. */
const parsedFlags = async () => [
  ...Object.keys((await loadCli([])).getCliFlags()),
  "screen",
  "join",
  "broker",
];

const helpText = async () => {
  const output = (await loadCli(["--help"])).getInfoOutput();
  if (output === null) throw new Error("--help printed nothing");
  return output;
};

/** The text between two lines of the help text that hold only a heading. */
const helpSection = (help: string, from: string, to: string) => {
  const match = new RegExp(`^\\s*${from}\\s*$([\\s\\S]*?)^\\s*${to}\\s*$`, "m").exec(help);
  if (match?.[1] === undefined) throw new Error(`No ${from} section in --help`);
  return match[1];
};

/** `--name`, not followed by a letter, digit or dash. */
const namesFlag = (text: string, name: string) =>
  new RegExp(`--${name}(?![\\w-])`).test(text);

const missingFrom = (text: string, names: readonly string[]) =>
  names.filter((name) => !namesFlag(text, name));

const sorted = (names: Iterable<string>) => [...names].sort();

// When a check fails, update the help text in src/utils/cli.ts, the README and
// docs/command-line-options.md together; do not add an allow-list.
test("the help text lists exactly the flags the parser reads", async () => {
  const options = helpSection(await helpText(), "Options", "Examples");
  const listed = [...options.matchAll(/^\s+--(\w+)/gm)].map((match) => match[1]);
  expect(sorted(listed)).toEqual(sorted(await parsedFlags()));
});

test("the README and the options guide name every flag", async () => {
  const flags = await parsedFlags();
  expect(missingFrom(readme, flags), "Flags missing from README.md").toEqual([]);
  expect(
    missingFrom(optionsGuide, [...flags, "help", "version"]),
    "Flags missing from docs/command-line-options.md",
  ).toEqual([]);
});

test("the help text and the options guide list exactly the screens", async () => {
  const screens = sorted(Object.keys(ROUTES));

  const inHelp = /--screen[^(]*\(([^)]*)\)/.exec(await helpText())?.[1] ?? "";
  expect(sorted(inHelp.split(",").map((name) => name.trim()))).toEqual(screens);

  const bullet = optionsGuide.split("\n").find((line) => line.startsWith("- `--screen`")) ?? "";
  const inGuide = /\(([^)]*)\)/.exec(bullet)?.[1] ?? "";
  const guideNames = [...inGuide.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
  expect(sorted(guideNames)).toEqual(screens);
});
