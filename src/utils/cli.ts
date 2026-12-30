import type { RoutePath } from "@/navigation";

import { parseRoomCode } from "@/features/Online/protocol/roomCode";
import { resolveScreen } from "@/navigation";
import { parseBrokerUrl } from "@/services/network/brokerUrl";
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
    --screen     Initial screen to show (home, settings, gameType, gameMode,
                 board, difficulty, firstPlayer, level, online, joinRoom,
                 room, game, records, about)
    --join       Code of the online room to join
    --broker     MQTT broker for online rooms (mqtts:// or wss://); both
                 players need the same one
    --sound      Enable or disable sound (true/false)
    --arrowNav   Enable or disable arrow key navigation (true/false)
    --showHistory Enable or disable game history display (true/false)
    --mobile     Mobile mode — disables arrow key navigation

  Examples
    $ t3core-cli --screen=gameMode
    $ t3core-cli --screen=settings
    $ t3core-cli --sound=false --arrowNav=false --showHistory=true
    $ t3core-cli --mobile
    $ t3core-cli --join ABCD-EFGH-JKMN-PQRS
`;

const BOOLEAN_FLAGS = ["sound", "arrowNav", "showHistory", "mobile"] as const;
type BooleanFlag = (typeof BOOLEAN_FLAGS)[number];

// Flag names match regardless of case and dashes: --arrowNav, --arrow-nav.
const normalizeName = (name: string) => name.toLowerCase().replace(/-/g, "");

const BOOLEAN_FLAG_NAMES = new Map<string, BooleanFlag>(
  BOOLEAN_FLAGS.map((flag) => [normalizeName(flag), flag]),
);
const TEXT_FLAGS = ["screen", "join", "broker"] as const;
type TextFlag = (typeof TEXT_FLAGS)[number];
const isTextFlag = (name: string): name is TextFlag =>
  TEXT_FLAGS.some((flag) => flag === name);

const BOOLEAN_VALUES = new Set(["true", "false"]);

type ParsedArgs = {
  flags: CliFlags;
  texts: Partial<Record<TextFlag, string>>;
};

const NO_FLAGS: CliFlags = {
  sound: undefined,
  arrowNav: undefined,
  showHistory: undefined,
  mobile: undefined,
};

/** A `--name` or `--name=value` argument, with the name normalized. */
type Option = { name: string; value: string | undefined };

const toOption = (arg: string): Option | null => {
  if (!arg.startsWith("--")) return null;
  const separator = arg.indexOf("=");
  return separator === -1
    ? { name: normalizeName(arg.slice(2)), value: undefined }
    : {
        name: normalizeName(arg.slice(2, separator)),
        value: arg.slice(separator + 1),
      };
};

// Each reader stores the option in `parsed` and returns how many of the
// following arguments it used as the option's value: 0 or 1.

const readText = (
  flag: TextFlag,
  value: string | undefined,
  next: string | undefined,
  parsed: ParsedArgs,
): number => {
  if (value !== undefined) {
    parsed.texts[flag] = value;
    return 0;
  }
  if (next === undefined || next.startsWith("--")) return 0;
  parsed.texts[flag] = next;
  return 1;
};

const readBoolean = (
  flag: BooleanFlag,
  value: string | undefined,
  next: string | undefined,
  parsed: ParsedArgs,
): number => {
  if (value !== undefined) {
    parsed.flags[flag] = value === "true";
    return 0;
  }
  if (next !== undefined && BOOLEAN_VALUES.has(next)) {
    parsed.flags[flag] = next === "true";
    return 1;
  }
  parsed.flags[flag] = true;
  return 0;
};

/** `--no-<flag>` without a value turns the flag off. */
const readNegated = ({ name, value }: Option, parsed: ParsedArgs): number => {
  const flag = name.startsWith("no")
    ? BOOLEAN_FLAG_NAMES.get(name.slice(2))
    : undefined;
  if (flag !== undefined && value === undefined) parsed.flags[flag] = false;
  return 0;
};

const readOption = (
  option: Option,
  next: string | undefined,
  parsed: ParsedArgs,
): number => {
  if (isTextFlag(option.name)) {
    return readText(option.name, option.value, next, parsed);
  }
  const flag = BOOLEAN_FLAG_NAMES.get(option.name);
  return flag === undefined
    ? readNegated(option, parsed)
    : readBoolean(flag, option.value, next, parsed);
};

/**
 * Reads the flags from the command-line arguments. Omitted boolean flags stay
 * undefined, so the saved settings apply. A boolean flag is true alone, takes
 * `=true`/`=false` or a following `true`/`false`, and `--no-<flag>` sets it to
 * false. A repeated flag keeps its last value; unknown flags, positional
 * arguments and everything after `--` are ignored.
 */
const parseArgs = (args: readonly string[]): ParsedArgs => {
  const parsed: ParsedArgs = { flags: { ...NO_FLAGS }, texts: {} };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === "--") break;
    const option = toOption(arg);
    if (option !== null) index += readOption(option, args[index + 1], parsed);
  }
  return parsed;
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

export const getInitialScreen = (): RoutePath => resolveScreen(parsed.texts.screen ?? "home");

/** The room to join, or null without a valid `--join`. */
export const getJoinCode = (): string | null =>
  parseRoomCode(parsed.texts.join ?? "");

/** The broker for this run, or null without a valid `--broker`. */
export const getBrokerUrl = (): string | null =>
  parseBrokerUrl(parsed.texts.broker ?? "");

/**
 * Why the command cannot start, or null. A mistyped broker must not fall back
 * to the public one. The messages leave the values out: a code or a password
 * in an address is secret.
 */
export const getArgsError = (): string | null => {
  const { join, broker } = parsed.texts;
  if (join !== undefined && getJoinCode() === null) {
    return "--join needs a room code, such as ABCD-EFGH-JKMN-PQRS.";
  }
  if (broker !== undefined && getBrokerUrl() === null) {
    return "--broker needs an mqtts:// or wss:// address.";
  }
  return null;
};

export const getCliFlags = (): CliFlags => ({ ...parsed.flags });
