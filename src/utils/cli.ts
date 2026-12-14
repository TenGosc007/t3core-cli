import type { RoutePath } from "@/navigation";

import { resolveScreen } from "@/navigation";
import packageJson from "package.json";

export type CliFlags = {
  sound: boolean | undefined;
  arrowNav: boolean | undefined;
  showHistory: boolean | undefined;
  mobile: boolean | undefined;
};

const HELP = `
  Usage
    $ t3core-cli

  Options
    --screen     Initial screen to show (home, settings, gameMode, board,
                 difficulty, firstPlayer, game, about)
    --sound      Enable or disable sound (true/false)
    --arrowNav   Enable or disable arrow key navigation (true/false)
    --showHistory Enable or disable game history display (true/false)
    --mobile     Mobile mode — disables arrow key navigation

  Examples
    $ t3core-cli --screen=gameMode
    $ t3core-cli --screen=settings
    $ t3core-cli --sound=false --arrowNav=false --showHistory=true
    $ t3core-cli --mobile
`;

const BOOLEAN_FLAGS = ["sound", "arrowNav", "showHistory", "mobile"] as const;
type BooleanFlag = (typeof BOOLEAN_FLAGS)[number];

// Flag names match regardless of case and dashes: --arrowNav, --arrow-nav.
const normalizeName = (name: string) => name.toLowerCase().replace(/-/g, "");

const BOOLEAN_FLAG_NAMES = new Map<string, BooleanFlag>(
  BOOLEAN_FLAGS.map((flag) => [normalizeName(flag), flag]),
);
const SCREEN_FLAG = "screen";
const BOOLEAN_VALUES = new Set(["true", "false"]);

type ParsedArgs = { flags: CliFlags; screen: string };

const NO_FLAGS: CliFlags = {
  sound: undefined,
  arrowNav: undefined,
  showHistory: undefined,
  mobile: undefined,
};

/**
 * Reads the flags from the command-line arguments. Omitted boolean flags stay
 * undefined, so the saved settings apply. A boolean flag is true alone, takes
 * `=true`/`=false` or a following `true`/`false`, and `--no-<flag>` sets it to
 * false. A repeated flag keeps its last value; unknown flags, positional
 * arguments and everything after `--` are ignored.
 */
const parseArgs = (args: readonly string[]): ParsedArgs => {
  const flags: CliFlags = { ...NO_FLAGS };
  let screen = "home";

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === "--") break;
    if (!arg.startsWith("--")) continue;

    const separator = arg.indexOf("=");
    const name = normalizeName(arg.slice(2, separator === -1 ? undefined : separator));
    const inlineValue = separator === -1 ? undefined : arg.slice(separator + 1);
    const next = args[index + 1];

    if (name === SCREEN_FLAG) {
      if (inlineValue !== undefined) {
        screen = inlineValue;
      } else if (next !== undefined && !next.startsWith("--")) {
        screen = next;
        index += 1;
      }
      continue;
    }

    const flag = BOOLEAN_FLAG_NAMES.get(name);
    if (flag !== undefined) {
      if (inlineValue !== undefined) {
        flags[flag] = inlineValue === "true";
      } else if (next !== undefined && BOOLEAN_VALUES.has(next)) {
        flags[flag] = next === "true";
        index += 1;
      } else {
        flags[flag] = true;
      }
      continue;
    }

    const negated = name.startsWith("no") ? BOOLEAN_FLAG_NAMES.get(name.slice(2)) : undefined;
    if (negated !== undefined && inlineValue === undefined) {
      flags[negated] = false;
    }
  }

  return { flags, screen };
};

const args = process.argv.slice(2);
const parsed = parseArgs(args);

/**
 * Text to print instead of starting the game: the usage for `--help` and the
 * version for `--version`, each only as the sole argument.
 */
export const getInfoOutput = (): string | null => {
  if (args.length !== 1) return null;
  if (args[0] === "--version") return packageJson.version;
  if (args[0] === "--help") return `\n  ${packageJson.description}\n${HELP}`;
  return null;
};

export const getInitialScreen = (): RoutePath => resolveScreen(parsed.screen);

export const getCliFlags = (): CliFlags => ({ ...parsed.flags });
